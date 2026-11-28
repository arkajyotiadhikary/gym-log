import { chartPoints, progressSeries, type ProgressSession } from '../progress';
import type { SessionId, SetNumbers } from '../types';

const s = (weightKg: number, reps: number): SetNumbers => ({ weightKg, reps });
const session = (id: number, finishedAt: number, sets: SetNumbers[]): ProgressSession => ({
  sessionId: id as SessionId,
  finishedAt,
  programName: 'Push Pull Legs',
  dayName: 'Push',
  sets,
});

describe('progressSeries', () => {
  test('a weighted exercise charts the heaviest set of each session, oldest first', () => {
    const newestFirst = [session(2, 200, [s(62.5, 8), s(60, 9)]), session(1, 100, [s(60, 8), s(60, 8)])];
    expect(progressSeries(newestFirst, false)).toEqual({
      metric: 'topWeightKg',
      points: [
        { sessionId: 1, at: 100, value: 60 },
        { sessionId: 2, at: 200, value: 62.5 },
      ],
    });
  });

  test('a bodyweight exercise charts the most reps, not the weight', () => {
    const series = progressSeries([session(1, 100, [s(0, 8), s(0, 10), s(0, 7)])], true);
    expect(series).toEqual({ metric: 'mostReps', points: [{ sessionId: 1, at: 100, value: 10 }] });
  });

  test('a session without sets gives no point, and no sessions give no points', () => {
    expect(progressSeries([session(1, 100, [])], false).points).toEqual([]);
    expect(progressSeries([], true)).toEqual({ metric: 'mostReps', points: [] });
  });
});

describe('chartPoints', () => {
  const box = { width: 220, height: 120, pad: 10 };

  test('values run left to right, and the highest value is at the top', () => {
    expect(chartPoints([60, 62.5, 65], box)).toEqual([
      { x: 10, y: 110 },
      { x: 110, y: 60 },
      { x: 210, y: 10 },
    ]);
  });

  test('a single value sits in the middle of the box', () => {
    expect(chartPoints([60], box)).toEqual([{ x: 110, y: 60 }]);
  });

  test('equal values form a flat line at half height', () => {
    expect(chartPoints([8, 8], box)).toEqual([
      { x: 10, y: 60 },
      { x: 210, y: 60 },
    ]);
  });
});
