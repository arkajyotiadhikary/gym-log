import type { EpochMs, SessionId, SetNumbers } from './types';

export type ProgressSession = {
  sessionId: SessionId;
  finishedAt: EpochMs;
  /** As they were when the session was finished. */
  programName: string;
  dayName: string;
  /** This exercise's checked sets, by setIndex. */
  sets: readonly SetNumbers[];
};

export type ProgressMetric = 'topWeightKg' | 'mostReps';

export type ProgressPoint = { sessionId: SessionId; at: EpochMs; value: number };

/**
 * One point per session, oldest first: the heaviest checked set's weight, or the most reps in a
 * set when the exercise is bodyweight. A session with no sets gives no point.
 */
export function progressSeries(
  sessions: readonly ProgressSession[],
  isBodyweight: boolean,
): { metric: ProgressMetric; points: readonly ProgressPoint[] } {
  const points = sessions
    .filter((session) => session.sets.length > 0)
    .map((session) => ({
      sessionId: session.sessionId,
      at: session.finishedAt,
      value: Math.max(...session.sets.map((set) => (isBodyweight ? set.reps : set.weightKg))),
    }))
    .sort((a, b) => a.at - b.at || a.sessionId - b.sessionId);
  return { metric: isBodyweight ? 'mostReps' : 'topWeightKg', points };
}

/**
 * Where each value of a line chart goes inside a box of the given size, y growing downwards.
 * Values are spread evenly from left to right and scaled between the lowest and the highest.
 * A single value sits in the middle; values that are all equal form a line at half height.
 */
export function chartPoints(
  values: readonly number[],
  box: { width: number; height: number; pad: number },
): { x: number; y: number }[] {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const innerWidth = box.width - 2 * box.pad;
  const innerHeight = box.height - 2 * box.pad;
  return values.map((value, index) => ({
    x: box.pad + (values.length === 1 ? innerWidth / 2 : (index / (values.length - 1)) * innerWidth),
    y: box.pad + (high === low ? innerHeight / 2 : (1 - (value - low) / (high - low)) * innerHeight),
  }));
}
