import {
  dayPositions,
  emptyProgramDraft,
  planProgramSave,
  type DayDraft,
  type ProgramDraft,
} from '@/logic/programDraft';
import type { DayId, Exercise, ExerciseId, ProgramId } from '@/logic/types';

import { InvariantError } from './errors';
import { listExercises } from './exercises';
import { raw, type Db } from './handle';
import { afterWrites, serial } from './queue';

type Sqlite = ReturnType<typeof raw>;

export type ProgramListItem = { id: ProgramId; name: string; isActive: boolean; dayNames: readonly string[] };

/** Visible programs, oldest first, each with its visible days in order. */
export async function listPrograms(db: Db): Promise<readonly ProgramListItem[]> {
  await afterWrites();
  const sqlite = raw(db);
  const programs = await sqlite.getAllAsync<{ id: number; name: string; isActive: number }>(
    'SELECT id, name, isActive FROM Program WHERE archivedAt IS NULL ORDER BY id',
  );
  const days = await sqlite.getAllAsync<{ programId: number; name: string }>(
    'SELECT programId, name FROM ProgramDay WHERE archivedAt IS NULL ORDER BY position, id',
  );
  return programs.map((program) => ({
    id: program.id as ProgramId,
    name: program.name,
    isActive: program.isActive === 1,
    dayNames: days.filter((day) => day.programId === program.id).map((day) => day.name),
  }));
}

/** The stored program as a draft: visible days only. Null when there is no such visible program. */
async function readDraft(sqlite: Sqlite, programId: ProgramId): Promise<ProgramDraft | null> {
  const program = await sqlite.getFirstAsync<{ name: string }>(
    'SELECT name FROM Program WHERE id = ? AND archivedAt IS NULL',
    programId,
  );
  if (program === null) return null;
  const days = await sqlite.getAllAsync<{ id: number; name: string }>(
    'SELECT id, name FROM ProgramDay WHERE programId = ? AND archivedAt IS NULL ORDER BY position, id',
    programId,
  );
  const links = await sqlite.getAllAsync<{
    dayId: number;
    exerciseId: number;
    targetSets: number;
    targetReps: number;
    startWeightKg: number;
  }>(
    `SELECT de.dayId, de.exerciseId, de.targetSets, de.targetReps, de.startWeightKg
     FROM DayExercise de JOIN ProgramDay d ON d.id = de.dayId
     WHERE d.programId = ? ORDER BY de.position`,
    programId,
  );
  return {
    id: programId,
    name: program.name,
    days: days.map((day) => ({
      id: day.id as DayId,
      name: day.name,
      exercises: links
        .filter((link) => link.dayId === day.id)
        .map((link) => ({
          exerciseId: link.exerciseId as ExerciseId,
          targetSets: link.targetSets,
          targetReps: link.targetReps,
          startWeightKg: link.startWeightKg,
        })),
    })),
  };
}

/**
 * What the editor starts from. programId null gives an empty draft for a new program.
 * `exercises` holds every exercise, hidden ones included, so the editor can show names.
 * Throws InvariantError when the program does not exist or is hidden.
 */
export async function loadProgramEditor(
  db: Db,
  programId: ProgramId | null,
): Promise<{ draft: ProgramDraft; exercises: readonly Exercise[] }> {
  const exercises = await listExercises(db, { includeHidden: true });
  if (programId === null) return { draft: emptyProgramDraft, exercises };
  const draft = await readDraft(raw(db), programId);
  if (draft === null) throw new InvariantError(`Program ${programId} does not exist.`);
  return { draft, exercises };
}

function validate(draft: ProgramDraft): void {
  if (draft.name.trim() === '') throw new InvariantError('A program needs a name.');
  for (const day of draft.days) {
    if (day.name.trim() === '') throw new InvariantError('A day needs a name.');
    const seen = new Set<ExerciseId>();
    for (const exercise of day.exercises) {
      if (seen.has(exercise.exerciseId)) throw new InvariantError(`${day.name} lists an exercise twice.`);
      seen.add(exercise.exerciseId);
      const whole = Number.isInteger(exercise.targetSets) && Number.isInteger(exercise.targetReps);
      if (!whole || exercise.targetSets < 1 || exercise.targetReps < 1 || !(exercise.startWeightKg >= 0)) {
        throw new InvariantError(`${day.name} has an exercise with a target below its minimum.`);
      }
    }
  }
}

/** An open workout with nothing checked is only a remembered day pick; it must not hold a day or a program in place. */
async function dropEmptyOpenSession(sqlite: Sqlite, ofProgram?: ProgramId): Promise<void> {
  await sqlite.runAsync(
    `DELETE FROM Session WHERE finishedAt IS NULL
     AND NOT EXISTS (SELECT 1 FROM SetLog WHERE sessionId = Session.id)
     AND (? IS NULL OR dayId IN (SELECT id FROM ProgramDay WHERE programId = ?))`,
    ofProgram ?? null,
    ofProgram ?? null,
  );
}

async function saveDay(sqlite: Sqlite, programId: ProgramId, day: DayDraft, position: number): Promise<void> {
  let dayId = day.id;
  if (dayId === null) {
    const inserted = await sqlite.runAsync(
      'INSERT INTO ProgramDay (programId, name, position) VALUES (?, ?, ?)',
      programId,
      day.name.trim(),
      position,
    );
    dayId = inserted.lastInsertRowId as DayId;
  } else {
    const updated = await sqlite.runAsync(
      'UPDATE ProgramDay SET name = ?, position = ? WHERE id = ? AND programId = ? AND archivedAt IS NULL',
      day.name.trim(),
      position,
      dayId,
      programId,
    );
    if (updated.changes === 0) throw new InvariantError(`Day ${dayId} is not a day of program ${programId}.`);
    await sqlite.runAsync('DELETE FROM DayExercise WHERE dayId = ?', dayId);
  }
  for (const [index, exercise] of day.exercises.entries()) {
    await sqlite.runAsync(
      `INSERT INTO DayExercise (dayId, exerciseId, position, targetSets, targetReps, startWeightKg)
       VALUES (?, ?, ?, ?, ?, ?)`,
      dayId,
      exercise.exerciseId,
      index,
      exercise.targetSets,
      exercise.targetReps,
      exercise.startWeightKg,
    );
  }
}

/**
 * Stores the draft in one transaction, following planProgramSave. A removed day is hidden when it
 * has a finished session or an open one with checked sets, else it is deleted. Throws
 * InvariantError when the draft is not valid: a name empty after trimming, a target below 1, a
 * weight below 0, or an exercise twice in a day. A new program becomes active only when no
 * program is active.
 */
export function saveProgram(
  db: Db,
  draft: ProgramDraft,
): Promise<{ programId: ProgramId; hiddenDayNames: readonly string[] }> {
  const sqlite = raw(db);
  validate(draft);
  return serial(async () => {
    let saved: { programId: ProgramId; hiddenDayNames: readonly string[] } | undefined;
    await sqlite.withTransactionAsync(async () => {
      const current = draft.id === null ? null : await readDraft(sqlite, draft.id);
      if (draft.id !== null && current === null) throw new InvariantError(`Program ${draft.id} does not exist.`);

      const withHistory = new Set(
        draft.id === null
          ? []
          : (
              await sqlite.getAllAsync<{ dayId: number }>(
                // An open workout with nothing checked is no history: it is only a remembered day pick.
                `SELECT DISTINCT s.dayId FROM Session s JOIN ProgramDay d ON d.id = s.dayId
                 WHERE d.programId = ?
                   AND (s.finishedAt IS NOT NULL OR EXISTS (SELECT 1 FROM SetLog WHERE sessionId = s.id))`,
                draft.id,
              )
            ).map((row) => row.dayId as DayId),
      );
      const plan = planProgramSave(current, draft, withHistory);

      let programId = plan.programId;
      if (programId === null) {
        const inserted = await sqlite.runAsync(
          `INSERT INTO Program (name, isActive)
           VALUES (?, NOT EXISTS (SELECT 1 FROM Program WHERE isActive = 1))`,
          plan.name.trim(),
        );
        programId = inserted.lastInsertRowId as ProgramId;
      } else {
        await sqlite.runAsync('UPDATE Program SET name = ? WHERE id = ?', plan.name.trim(), programId);
      }

      const now = Date.now();
      // A removed day must leave Today, so an empty day pick on it goes too. A workout with checked sets stays.
      for (const dayId of [...plan.hideDays, ...plan.deleteDays]) {
        await sqlite.runAsync(
          `DELETE FROM Session WHERE dayId = ? AND finishedAt IS NULL
           AND NOT EXISTS (SELECT 1 FROM SetLog WHERE sessionId = Session.id)`,
          dayId,
        );
      }
      for (const dayId of plan.hideDays) {
        await sqlite.runAsync('UPDATE ProgramDay SET archivedAt = ? WHERE id = ?', now, dayId);
      }
      for (const dayId of plan.deleteDays) {
        await sqlite.runAsync('DELETE FROM ProgramDay WHERE id = ?', dayId);
      }

      const storedOrder = (
        await sqlite.getAllAsync<{ id: number }>(
          'SELECT id FROM ProgramDay WHERE programId = ? ORDER BY position, id',
          programId,
        )
      ).map((row) => row.id as DayId);
      const positions = dayPositions(
        storedOrder,
        plan.days.map((day) => day.id),
      );
      for (const [dayId, position] of positions.hidden) {
        await sqlite.runAsync('UPDATE ProgramDay SET position = ? WHERE id = ?', position, dayId);
      }
      for (const [index, day] of plan.days.entries()) {
        await saveDay(sqlite, programId, day, positions.kept[index] ?? 2 * index);
      }

      const hidden = new Set(plan.hideDays);
      saved = {
        programId,
        hiddenDayNames: (current?.days ?? []).filter((d) => d.id !== null && hidden.has(d.id)).map((d) => d.name),
      };
    });
    if (saved === undefined) throw new Error('The save did not run.');
    return saved;
  });
}

/**
 * Makes this program the one Today follows. A started workout with checked sets stays open until
 * it is finished; an open one with nothing checked is dropped, so Today shows the new program.
 * Throws InvariantError when the program does not exist or is hidden.
 */
export function setActiveProgram(db: Db, programId: ProgramId): Promise<void> {
  const sqlite = raw(db);
  return serial(() =>
    sqlite.withTransactionAsync(async () => {
      await sqlite.runAsync('UPDATE Program SET isActive = 0 WHERE isActive = 1');
      const activated = await sqlite.runAsync(
        'UPDATE Program SET isActive = 1 WHERE id = ? AND archivedAt IS NULL',
        programId,
      );
      if (activated.changes === 0) throw new InvariantError(`Program ${programId} does not exist.`);
      await dropEmptyOpenSession(sqlite);
    }),
  );
}

/**
 * Hidden if any of its days has a finished session or an open one with checked sets, else deleted
 * with its days. Either way it stops being active.
 */
export function deleteProgram(db: Db, programId: ProgramId): Promise<'deleted' | 'hidden'> {
  const sqlite = raw(db);
  return serial(async () => {
    let outcome: 'deleted' | 'hidden' = 'deleted';
    await sqlite.withTransactionAsync(async () => {
      await dropEmptyOpenSession(sqlite, programId);
      const used = await sqlite.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM Session s JOIN ProgramDay d ON d.id = s.dayId WHERE d.programId = ?',
        programId,
      );
      if (used !== null && used.n > 0) {
        outcome = 'hidden';
        await sqlite.runAsync('UPDATE Program SET isActive = 0, archivedAt = ? WHERE id = ?', Date.now(), programId);
      } else {
        await sqlite.runAsync('DELETE FROM Program WHERE id = ?', programId);
      }
    });
    return outcome;
  });
}
