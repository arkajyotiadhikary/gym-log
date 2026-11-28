import type { TodayWorkout } from '../today';
import type {
  DayId,
  DayRef,
  ExerciseHistory,
  ExerciseId,
  LoggedSet,
  PlannedExercise,
  SetNumbers,
} from '../types';

export const s = (weightKg: number, reps: number): SetNumbers => ({ weightKg, reps });

export const exId = (n: number) => n as ExerciseId;
export const dayId = (n: number) => n as DayId;

export const day = (id: number, name: string, position: number, archived = false): DayRef => ({
  id: dayId(id),
  name,
  position,
  archived,
});

export const planned = (id: number, name: string, over: Partial<PlannedExercise> = {}): PlannedExercise => ({
  exerciseId: exId(id),
  name,
  isBodyweight: false,
  targetSets: 3,
  targetReps: 8,
  startWeightKg: 20,
  ...over,
});

export const logged = (exerciseId: number, setIndex: number, numbers: SetNumbers): LoggedSet => ({
  exerciseId: exId(exerciseId),
  setIndex,
  numbers,
});

export const history = (
  entries: [number, Partial<ExerciseHistory>][],
): Map<ExerciseId, ExerciseHistory> =>
  new Map(
    entries.map(([id, h]) => [
      exId(id),
      { inLastSessionOfDay: [], inLastSessionOfExercise: [], ...h },
    ]),
  );

export const workout = (over: Partial<TodayWorkout> = {}): TodayWorkout => ({
  sessionId: null,
  day: day(1, 'Push', 0),
  plan: [planned(1, 'Bench press')],
  offPlan: [],
  history: new Map(),
  logged: [],
  ...over,
});
