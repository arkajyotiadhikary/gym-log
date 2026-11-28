import type { Exercise, ExerciseId } from '@/logic/types';

import { InvariantError, NameTakenError } from './errors';
import { raw, type Db } from './handle';
import { afterWrites, serial } from './queue';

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

const SELECT_EXERCISE = 'SELECT id, name, isBodyweight, archivedAt FROM Exercise';

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') throw new InvariantError('An exercise needs a name.');
  return trimmed;
}

/**
 * Returns the exercise with this name if there is one, un-hiding it; names are compared without
 * case. Otherwise creates it. An existing exercise keeps its own bodyweight setting.
 */
export function createExercise(db: Db, input: { name: string; isBodyweight: boolean }): Promise<Exercise> {
  const sqlite = raw(db);
  const name = cleanName(input.name);
  return serial(async () => {
    const existing = await sqlite.getFirstAsync<ExerciseRow>(`${SELECT_EXERCISE} WHERE name = ?`, name);
    if (existing !== null) {
      await sqlite.runAsync('UPDATE Exercise SET archivedAt = NULL WHERE id = ?', existing.id);
      return toExercise({ ...existing, archivedAt: null });
    }
    const inserted = await sqlite.runAsync(
      'INSERT INTO Exercise (name, isBodyweight) VALUES (?, ?)',
      name,
      input.isBodyweight ? 1 : 0,
    );
    return { id: inserted.lastInsertRowId as ExerciseId, name, isBodyweight: input.isBodyweight, archived: false };
  });
}

/** A rename applies everywhere, past sessions included. Throws NameTakenError when another exercise has the name. */
export function updateExercise(
  db: Db,
  id: ExerciseId,
  patch: { name?: string; isBodyweight?: boolean },
): Promise<Exercise> {
  const sqlite = raw(db);
  const name = patch.name === undefined ? undefined : cleanName(patch.name);
  return serial(async () => {
    if (name !== undefined) {
      const clash = await sqlite.getFirstAsync<{ id: number }>(
        'SELECT id FROM Exercise WHERE name = ? AND id <> ?',
        name,
        id,
      );
      if (clash !== null) throw new NameTakenError(clash.id as ExerciseId);
      await sqlite.runAsync('UPDATE Exercise SET name = ? WHERE id = ?', name, id);
    }
    if (patch.isBodyweight !== undefined) {
      await sqlite.runAsync('UPDATE Exercise SET isBodyweight = ? WHERE id = ?', patch.isBodyweight ? 1 : 0, id);
    }
    const row = await sqlite.getFirstAsync<ExerciseRow>(`${SELECT_EXERCISE} WHERE id = ?`, id);
    if (row === null) throw new InvariantError(`Exercise ${id} does not exist.`);
    return toExercise(row);
  });
}

/**
 * Hidden from pickers if it has any logged set, and it stays in the days that use it. Otherwise
 * deleted, and its day links go with it.
 */
export function deleteExercise(db: Db, id: ExerciseId): Promise<'deleted' | 'hidden'> {
  const sqlite = raw(db);
  return serial(async () => {
    let outcome: 'deleted' | 'hidden' = 'deleted';
    await sqlite.withTransactionAsync(async () => {
      const logged = await sqlite.getFirstAsync<{ id: number }>('SELECT id FROM SetLog WHERE exerciseId = ? LIMIT 1', id);
      if (logged !== null) {
        outcome = 'hidden';
        await sqlite.runAsync('UPDATE Exercise SET archivedAt = ? WHERE id = ?', Date.now(), id);
      } else {
        await sqlite.runAsync('DELETE FROM Exercise WHERE id = ?', id);
      }
    });
    return outcome;
  });
}
