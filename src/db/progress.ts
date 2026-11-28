import { progressSeries, type ProgressMetric, type ProgressPoint, type ProgressSession } from '@/logic/progress';
import type { EpochMs, Exercise, ExerciseId, SessionId } from '@/logic/types';

import { InvariantError } from './errors';
import { raw, type Db } from './handle';
import { afterWrites } from './queue';

export type ProgressListItem = {
  exerciseId: ExerciseId;
  name: string;
  isBodyweight: boolean;
  archived: boolean;
  lastDoneAt: EpochMs;
  sessionCount: number;
};

/** Every exercise with a set in a finished session, hidden ones included. Most recently done first. */
export async function listProgress(db: Db): Promise<readonly ProgressListItem[]> {
  await afterWrites();
  const rows = await raw(db).getAllAsync<{
    id: number;
    name: string;
    isBodyweight: number;
    archivedAt: number | null;
    lastDoneAt: number;
    sessionCount: number;
  }>(
    `SELECT e.id, e.name, e.isBodyweight, e.archivedAt,
            MAX(s.finishedAt) AS lastDoneAt, COUNT(DISTINCT s.id) AS sessionCount
     FROM SetLog l JOIN Session s ON s.id = l.sessionId JOIN Exercise e ON e.id = l.exerciseId
     WHERE s.finishedAt IS NOT NULL
     GROUP BY e.id
     ORDER BY lastDoneAt DESC, e.name COLLATE NOCASE`,
  );
  return rows.map((row) => ({
    exerciseId: row.id as ExerciseId,
    name: row.name,
    isBodyweight: row.isBodyweight === 1,
    archived: row.archivedAt !== null,
    lastDoneAt: row.lastDoneAt,
    sessionCount: row.sessionCount,
  }));
}

/**
 * One exercise's finished sessions, newest first, and the chart points made from them, oldest
 * first. The open workout is left out. Throws InvariantError when the exercise does not exist.
 */
export async function getExerciseProgress(
  db: Db,
  id: ExerciseId,
): Promise<{
  exercise: Exercise;
  metric: ProgressMetric;
  points: readonly ProgressPoint[];
  sessions: readonly ProgressSession[];
}> {
  await afterWrites();
  const sqlite = raw(db);
  const row = await sqlite.getFirstAsync<{ name: string; isBodyweight: number; archivedAt: number | null }>(
    'SELECT name, isBodyweight, archivedAt FROM Exercise WHERE id = ?',
    id,
  );
  if (row === null) throw new InvariantError(`Exercise ${id} does not exist.`);
  const exercise: Exercise = {
    id,
    name: row.name,
    isBodyweight: row.isBodyweight === 1,
    archived: row.archivedAt !== null,
  };

  const sets = await sqlite.getAllAsync<{
    sessionId: number;
    finishedAt: number;
    programName: string;
    dayName: string;
    weightKg: number;
    reps: number;
  }>(
    `SELECT s.id AS sessionId, s.finishedAt, s.programName, s.dayName, l.weightKg, l.reps
     FROM SetLog l JOIN Session s ON s.id = l.sessionId
     WHERE l.exerciseId = ? AND s.finishedAt IS NOT NULL
     ORDER BY s.finishedAt DESC, s.id DESC, l.setIndex`,
    id,
  );
  // Sets arrive grouped by session. The list type is writable here only so they can be pushed.
  const sessions: (ProgressSession & { sets: { weightKg: number; reps: number }[] })[] = [];
  for (const set of sets) {
    let session = sessions[sessions.length - 1];
    if (session === undefined || session.sessionId !== set.sessionId) {
      session = {
        sessionId: set.sessionId as SessionId,
        finishedAt: set.finishedAt,
        programName: set.programName,
        dayName: set.dayName,
        sets: [],
      };
      sessions.push(session);
    }
    session.sets.push({ weightKg: set.weightKg, reps: set.reps });
  }

  return { exercise, ...progressSeries(sessions, exercise.isBodyweight), sessions };
}
