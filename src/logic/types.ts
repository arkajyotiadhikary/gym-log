export type Brand<T, B extends string> = T & { readonly __brand: B };
export type ExerciseId = Brand<number, 'ExerciseId'>;
export type ProgramId = Brand<number, 'ProgramId'>;
export type DayId = Brand<number, 'DayId'>;
export type SessionId = Brand<number, 'SessionId'>;
export type EpochMs = number;

/** weightKg 0 = bodyweight, shown as "BW". reps ≥ 1. */
export type SetNumbers = { readonly weightKg: number; readonly reps: number };

export type Exercise = { id: ExerciseId; name: string; isBodyweight: boolean; archived: boolean };

export type DayRef = { id: DayId; name: string; position: number; archived: boolean };

export type PlannedExercise = {
  exerciseId: ExerciseId;
  name: string;
  isBodyweight: boolean;
  targetSets: number;
  targetReps: number;
  startWeightKg: number;
};

export type ExerciseRef = { exerciseId: ExerciseId; name: string; isBodyweight: boolean };

/** What src/db fetches. lastTime() decides which one counts. Each list is in setIndex order; [] means none. */
export type ExerciseHistory = {
  /** This exercise's sets in the most recent finished session of the shown day. */
  inLastSessionOfDay: readonly SetNumbers[];
  /** This exercise's sets in its most recent finished session on any day. */
  inLastSessionOfExercise: readonly SetNumbers[];
};

export type LoggedSet = { exerciseId: ExerciseId; setIndex: number; numbers: SetNumbers };
