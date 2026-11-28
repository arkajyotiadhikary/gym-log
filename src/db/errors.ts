import type { ExerciseId } from '@/logic/types';

/** Another exercise already has this name (names are compared without case). */
export class NameTakenError extends Error {
  override readonly name = 'NameTakenError';
  constructor(readonly takenBy: ExerciseId) {
    super('An exercise with this name already exists.');
  }
}

/** A caller broke a contract of a storage function. */
export class InvariantError extends Error {
  override readonly name = 'InvariantError';
}
