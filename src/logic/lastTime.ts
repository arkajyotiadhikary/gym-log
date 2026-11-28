import type { ExerciseHistory, PlannedExercise, SetNumbers } from './types';

/** The sets to pre-fill from: the shown day's last session, else the exercise's last sets from any day. */
export function lastTime(h: ExerciseHistory): readonly SetNumbers[] {
  return h.inLastSessionOfDay.length > 0 ? h.inLastSessionOfDay : h.inLastSessionOfExercise;
}

/**
 * max(targetSets, last.length) rows. Row i takes last[i]; rows past the end of last repeat its final
 * row; when last is empty every row is startWeightKg × targetReps.
 */
export function prefillRows(p: PlannedExercise, last: readonly SetNumbers[]): readonly SetNumbers[] {
  const count = Math.max(p.targetSets, last.length);
  const fallback: SetNumbers = last[last.length - 1] ?? { weightKg: p.startWeightKg, reps: p.targetReps };
  return Array.from({ length: count }, (_, i) => last[i] ?? fallback);
}
