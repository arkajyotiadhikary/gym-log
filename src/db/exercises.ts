import type { Exercise, ExerciseId } from '@/logic/types';

import { raw, type Db } from './handle';
import { afterWrites } from './queue';

type ExerciseRow = { id: number; name: string; isBodyweight: number; archivedAt: number | null };

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id as ExerciseId,
    name: row.name,
    isBodyweight: row.isBodyweight === 1,
    archived: row.archivedAt !== null,
  };
}

/** By name. Hidden exercises are left out unless asked for. */
export async function listExercises(db: Db, opts?: { includeHidden?: boolean }): Promise<readonly Exercise[]> {
  await afterWrites();
  const rows = await raw(db).getAllAsync<ExerciseRow>(
    `SELECT id, name, isBodyweight, archivedAt FROM Exercise
     ${opts?.includeHidden === true ? '' : 'WHERE archivedAt IS NULL'}
     ORDER BY name COLLATE NOCASE`,
  );
  return rows.map(toExercise);
}
