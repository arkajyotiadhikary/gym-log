import { nextDay } from '@/logic/nextDay';
import { summarize, type WorkoutSummary } from '@/logic/summary';
import type { TodayData } from '@/logic/today';
import type {
  DayId,
  DayRef,
  ExerciseHistory,
  ExerciseId,
  ExerciseRef,
  LoggedSet,
  PlannedExercise,
  ProgramId,
  SessionId,
  SetNumbers,
} from '@/logic/types';

import { InvariantError } from './errors';
import { raw, type Db } from './handle';
import { afterWrites, serial } from './queue';

type DayRow = { id: number; programId: number; name: string; position: number; archivedAt: number | null };

function toDayRef(row: DayRow): DayRef {
  return { id: row.id as DayId, name: row.name, position: row.position, archived: row.archivedAt !== null };
}

function placeholders(count: number): string {
  return Array.from({ length: count }, () => '?').join(', ');
}

/** Groups rows that arrive ordered by setIndex into one list of sets per exercise. */
function setsByExercise(
  rows: readonly { exerciseId: number; weightKg: number; reps: number }[],
): Map<ExerciseId, SetNumbers[]> {
  const byExercise = new Map<ExerciseId, SetNumbers[]>();
  for (const row of rows) {
    const id = row.exerciseId as ExerciseId;
    const sets = byExercise.get(id) ?? [];
    sets.push({ weightKg: row.weightKg, reps: row.reps });
    byExercise.set(id, sets);
  }
  return byExercise;
}

/**
 * What the Today screen shows: the open workout if there is one, else the next day of the
 * active program, with everything needed to pre-fill it.
 */
export async function loadToday(db: Db): Promise<TodayData> {
  await afterWrites();
  return readToday(db);
}

/** loadToday for use inside a queued write, where waiting for the queue would never end. */
async function readToday(db: Db): Promise<TodayData> {
  const sqlite = raw(db);

  const open = await sqlite.getFirstAsync<{ id: number; dayId: number }>(
    'SELECT id, dayId FROM Session WHERE finishedAt IS NULL',
  );
  const active = await sqlite.getFirstAsync<{ id: number; name: string }>(
    'SELECT id, name FROM Program WHERE isActive = 1 AND archivedAt IS NULL',
  );
  const activeDays =
    active === null
      ? []
      : await sqlite.getAllAsync<DayRow>(
          'SELECT id, programId, name, position, archivedAt FROM ProgramDay WHERE programId = ?',
          active.id,
        );

  let shownDayId: number;
  if (open !== null) {
    shownDayId = open.dayId;
  } else {
    if (active === null) return { kind: 'noActiveProgram' };
    const lastFinished = await sqlite.getFirstAsync<{ dayId: number }>(
      `SELECT s.dayId FROM Session s JOIN ProgramDay d ON d.id = s.dayId
       WHERE d.programId = ? AND s.finishedAt IS NOT NULL
       ORDER BY s.finishedAt DESC, s.id DESC LIMIT 1`,
      active.id,
    );
    const next = nextDay(activeDays.map(toDayRef), (lastFinished?.dayId ?? null) as DayId | null);
    if (next === null) {
      return { kind: 'noDays', programId: active.id as ProgramId, programName: active.name };
    }
    shownDayId = next;
  }

  const shown = await sqlite.getFirstAsync<DayRow & { programName: string }>(
    `SELECT d.id, d.programId, d.name, d.position, d.archivedAt, p.name AS programName
     FROM ProgramDay d JOIN Program p ON p.id = d.programId WHERE d.id = ?`,
    shownDayId,
  );
  if (shown === null) throw new Error(`Day ${shownDayId} is missing.`);

  // The open workout can belong to a program that is no longer the active one.
  const siblings = (
    shown.programId === active?.id
      ? activeDays
      : await sqlite.getAllAsync<DayRow>(
          'SELECT id, programId, name, position, archivedAt FROM ProgramDay WHERE programId = ?',
          shown.programId,
        )
  )
    .filter((d) => d.archivedAt === null)
    .sort((a, b) => a.position - b.position);
  const indexAmongVisible = siblings.findIndex((d) => d.id === shown.id);

  const plan = (
    await sqlite.getAllAsync<{
      exerciseId: number;
      name: string;
      isBodyweight: number;
      targetSets: number;
      targetReps: number;
      startWeightKg: number;
    }>(
      `SELECT de.exerciseId, e.name, e.isBodyweight, de.targetSets, de.targetReps, de.startWeightKg
       FROM DayExercise de JOIN Exercise e ON e.id = de.exerciseId
       WHERE de.dayId = ? ORDER BY de.position`,
      shown.id,
    )
  ).map(
    (row): PlannedExercise => ({
      exerciseId: row.exerciseId as ExerciseId,
      name: row.name,
      isBodyweight: row.isBodyweight === 1,
      targetSets: row.targetSets,
      targetReps: row.targetReps,
      startWeightKg: row.startWeightKg,
    }),
  );

  const logged: LoggedSet[] =
    open === null
      ? []
      : (
          await sqlite.getAllAsync<{ exerciseId: number; setIndex: number; weightKg: number; reps: number }>(
            'SELECT exerciseId, setIndex, weightKg, reps FROM SetLog WHERE sessionId = ? ORDER BY exerciseId, setIndex',
            open.id,
          )
        ).map((row) => ({
          exerciseId: row.exerciseId as ExerciseId,
          setIndex: row.setIndex,
          numbers: { weightKg: row.weightKg, reps: row.reps },
        }));

  const plannedIds = new Set<number>(plan.map((p) => p.exerciseId));
  const offPlanIds = [...new Set(logged.map((s) => s.exerciseId as number))].filter((id) => !plannedIds.has(id));
  const offPlan: ExerciseRef[] =
    offPlanIds.length === 0
      ? []
      : (
          await sqlite.getAllAsync<{ id: number; name: string; isBodyweight: number }>(
            `SELECT id, name, isBodyweight FROM Exercise WHERE id IN (${placeholders(offPlanIds.length)}) ORDER BY name`,
            offPlanIds,
          )
        ).map((row) => ({
          exerciseId: row.id as ExerciseId,
          name: row.name,
          isBodyweight: row.isBodyweight === 1,
        }));

  const exerciseIds = [...plannedIds, ...offPlanIds];
  const history = new Map<ExerciseId, ExerciseHistory>();
  if (exerciseIds.length > 0) {
    const inDay = setsByExercise(
      await sqlite.getAllAsync<{ exerciseId: number; weightKg: number; reps: number }>(
        `SELECT exerciseId, weightKg, reps FROM SetLog
         WHERE sessionId = (
           SELECT id FROM Session WHERE dayId = ? AND finishedAt IS NOT NULL
           ORDER BY finishedAt DESC, id DESC LIMIT 1
         )
         ORDER BY exerciseId, setIndex`,
        shown.id,
      ),
    );
    const anyDay = setsByExercise(
      await sqlite.getAllAsync<{ exerciseId: number; weightKg: number; reps: number }>(
        // The latest finished session is picked once per exercise, then its sets are joined in.
        `WITH last AS (
           SELECT e.id AS exerciseId,
                  (SELECT s.id FROM SetLog l2 JOIN Session s ON s.id = l2.sessionId
                   WHERE l2.exerciseId = e.id AND s.finishedAt IS NOT NULL
                   ORDER BY s.finishedAt DESC, s.id DESC LIMIT 1) AS sessionId
           FROM Exercise e WHERE e.id IN (${placeholders(exerciseIds.length)})
         )
         SELECT l.exerciseId, l.weightKg, l.reps
         FROM SetLog l JOIN last ON l.exerciseId = last.exerciseId AND l.sessionId = last.sessionId
         ORDER BY l.exerciseId, l.setIndex`,
        exerciseIds,
      ),
    );
    for (const id of exerciseIds as ExerciseId[]) {
      history.set(id, {
        inLastSessionOfDay: inDay.get(id) ?? [],
        inLastSessionOfExercise: anyDay.get(id) ?? [],
      });
    }
  }

  return {
    kind: 'ready',
    workout: {
      sessionId: (open?.id ?? null) as SessionId | null,
      day: toDayRef(shown),
      plan,
      offPlan,
      history,
      logged,
    },
    programName: shown.programName,
    dayNumber: indexAmongVisible === -1 ? null : indexAmongVisible + 1,
    dayCount: siblings.length,
    pickerDays: activeDays
      .filter((d) => d.archivedAt === null)
      .sort((a, b) => a.position - b.position)
      .map(toDayRef),
  };
}

/**
 * Marks a set done. Opens a session for dayId if none is open, with a copy of the program and day
 * names. Logging the same row again replaces its numbers, so a double tap is harmless.
 * Throws InvariantError if the open session belongs to another day.
 */
export function logSet(db: Db, input: { dayId: DayId; set: LoggedSet }): Promise<SessionId> {
  const sqlite = raw(db);
  const { dayId, set } = input;
  return serial(async () => {
    let sessionId = 0;
    await sqlite.withTransactionAsync(async () => {
      const open = await sqlite.getFirstAsync<{ id: number; dayId: number }>(
        'SELECT id, dayId FROM Session WHERE finishedAt IS NULL',
      );
      if (open !== null && open.dayId !== dayId) {
        throw new InvariantError(`The open workout belongs to day ${open.dayId}, not day ${dayId}.`);
      }
      sessionId = open?.id ?? (await openSession(db, dayId));
      await sqlite.runAsync(
        `INSERT INTO SetLog (sessionId, exerciseId, setIndex, weightKg, reps, completedAt)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (sessionId, exerciseId, setIndex)
         DO UPDATE SET weightKg = excluded.weightKg, reps = excluded.reps`,
        sessionId,
        set.exerciseId,
        set.setIndex,
        set.numbers.weightKg,
        set.numbers.reps,
        Date.now(),
      );
    });
    return sessionId as SessionId;
  });
}

/** Undoes a check. Does nothing if there is no such row. The session stays open, even if empty. */
export function unlogSet(db: Db, input: { exerciseId: ExerciseId; setIndex: number }): Promise<void> {
  const sqlite = raw(db);
  return serial(async () => {
    await sqlite.runAsync(
      `DELETE FROM SetLog
       WHERE sessionId = (SELECT id FROM Session WHERE finishedAt IS NULL)
         AND exerciseId = ? AND setIndex = ?`,
      input.exerciseId,
      input.setIndex,
    );
  });
}

/** Inserts the open session for a day. The caller holds the transaction. */
async function openSession(db: Db, dayId: DayId): Promise<number> {
  const sqlite = raw(db);
  const names = await sqlite.getFirstAsync<{ dayName: string; programName: string }>(
    `SELECT d.name AS dayName, p.name AS programName
     FROM ProgramDay d JOIN Program p ON p.id = d.programId WHERE d.id = ?`,
    dayId,
  );
  if (names === null) throw new InvariantError(`Day ${dayId} does not exist.`);
  const inserted = await sqlite.runAsync(
    'INSERT INTO Session (dayId, programName, dayName, startedAt) VALUES (?, ?, ?, ?)',
    dayId,
    names.programName,
    names.dayName,
    Date.now(),
  );
  return inserted.lastInsertRowId;
}

/**
 * Shows another day. With no open session it opens an empty one for dayId, so the choice survives
 * a reload. With an open session it moves that session to dayId; its logged sets come along and
 * show as off-plan when their exercise is not in that day.
 */
export function switchDay(db: Db, dayId: DayId): Promise<void> {
  const sqlite = raw(db);
  return serial(() =>
    sqlite.withTransactionAsync(async () => {
      const open = await sqlite.getFirstAsync<{ id: number }>('SELECT id FROM Session WHERE finishedAt IS NULL');
      if (open === null) {
        await openSession(db, dayId);
        return;
      }
      const moved = await sqlite.runAsync(
        `UPDATE Session SET dayId = $day,
           dayName = (SELECT name FROM ProgramDay WHERE id = $day),
           programName = (SELECT p.name FROM ProgramDay d JOIN Program p ON p.id = d.programId WHERE d.id = $day)
         WHERE id = $id AND EXISTS (SELECT 1 FROM ProgramDay WHERE id = $day)`,
        { $id: open.id, $day: dayId },
      );
      if (moved.changes === 0) throw new InvariantError(`Day ${dayId} does not exist.`);
    }),
  );
}

export type FinishResult =
  | { kind: 'finished'; summary: WorkoutSummary }
  /** Nothing was checked; the session is gone and the next day did not move. */
  | { kind: 'discarded' }
  /** The day had no exercises; it counts as done and the next day moved on. */
  | { kind: 'skipped' };

/**
 * Ends the open workout. With checked sets: builds the summary, refreshes the session's name
 * copies and sets finishedAt. With none (or no open session): deletes the session, so the next
 * day does not move. A day with no exercises (a rest day) has nothing to check, so it is recorded
 * as finished with no sets and the next day moves on.
 */
export function finishWorkout(db: Db): Promise<FinishResult> {
  const sqlite = raw(db);
  return serial(async () => {
    let result: FinishResult = { kind: 'discarded' };
    await sqlite.withTransactionAsync(async () => {
      const before = await readToday(db);
      if (before.kind !== 'ready') return;
      const { workout } = before;
      if (workout.plan.length === 0 && workout.logged.length === 0) {
        const restId = workout.sessionId ?? (await openSession(db, workout.day.id));
        await sqlite.runAsync('UPDATE Session SET finishedAt = ? WHERE id = ?', Date.now(), restId);
        result = { kind: 'skipped' };
        return;
      }
      if (workout.sessionId === null) return;
      const sessionId = workout.sessionId;
      if (before.workout.logged.length === 0) {
        await sqlite.runAsync('DELETE FROM Session WHERE id = ?', sessionId);
        return;
      }
      await sqlite.runAsync(
        `UPDATE Session SET finishedAt = ?, dayName = ?, programName = ? WHERE id = ?`,
        Date.now(),
        before.workout.day.name,
        before.programName,
        sessionId,
      );
      // The summary compares against the history from before this session was finished;
      // the next day is whatever Today shows once it is.
      const after = await readToday(db);
      const next = after.kind === 'ready' ? { id: after.workout.day.id, name: after.workout.day.name } : null;
      result = { kind: 'finished', summary: summarize(before.workout, next) };
    });
    return result;
  });
}
