import type { Delta } from './delta';
import { buildExercises, emptyDraft, type TodayWorkout } from './today';
import type { DayId, ExerciseId, SetNumbers } from './types';

export type WorkoutSummary = {
  dayName: string;
  setsDone: number;
  /** Sum of weightKg × reps over checked sets; bodyweight sets add 0. */
  totalKg: number;
  /** The best improved set per exercise: highest weight, then reps. */
  improvements: readonly { exerciseId: ExerciseId; name: string; best: SetNumbers; delta: Delta }[];
  nextDay: { id: DayId; name: string } | null;
};

/** Works from the stored workout only; it never sees the header, the picker, the view or the draft. */
export function summarize(
  workout: TodayWorkout,
  next: { id: DayId; name: string } | null,
): WorkoutSummary {
  const improvements: WorkoutSummary['improvements'][number][] = [];
  for (const exercise of buildExercises(workout, emptyDraft)) {
    let best: { numbers: SetNumbers; delta: Delta } | null = null;
    for (const row of exercise.rows) {
      if (!row.done || row.delta === null) continue;
      const better =
        best === null ||
        row.numbers.weightKg > best.numbers.weightKg ||
        (row.numbers.weightKg === best.numbers.weightKg && row.numbers.reps > best.numbers.reps);
      if (better) best = { numbers: row.numbers, delta: row.delta };
    }
    if (best !== null) {
      improvements.push({
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        best: best.numbers,
        delta: best.delta,
      });
    }
  }
  return {
    dayName: workout.day.name,
    setsDone: workout.logged.length,
    totalKg: workout.logged.reduce((sum, s) => sum + s.numbers.weightKg * s.numbers.reps, 0),
    improvements,
    nextDay: next,
  };
}
