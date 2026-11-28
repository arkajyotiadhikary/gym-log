import { lastTime, prefillRows } from '../lastTime';
import { planned, s } from './fixtures';

describe('lastTime', () => {
  it('uses the last session of the same day when it has the exercise', () => {
    expect(
      lastTime({ inLastSessionOfDay: [s(60, 8)], inLastSessionOfExercise: [s(70, 5)] }),
    ).toEqual([s(60, 8)]);
  });

  it('falls back to the exercise on any day when the day skipped it', () => {
    expect(lastTime({ inLastSessionOfDay: [], inLastSessionOfExercise: [s(60, 8)] })).toEqual([s(60, 8)]);
  });

  it('is empty when the exercise was never done', () => {
    expect(lastTime({ inLastSessionOfDay: [], inLastSessionOfExercise: [] })).toEqual([]);
  });
});

describe('prefillRows', () => {
  const bench = planned(1, 'Bench press'); // 3 sets, 20 kg × 8

  it('uses the starting weight and target reps when there is no history', () => {
    expect(prefillRows(bench, [])).toEqual([s(20, 8), s(20, 8), s(20, 8)]);
  });

  it('shows 0 kg rows for a bodyweight exercise with no history', () => {
    const pullUp = planned(2, 'Pull-up', { isBodyweight: true, startWeightKg: 0, targetSets: 2 });
    expect(prefillRows(pullUp, [])).toEqual([s(0, 8), s(0, 8)]);
  });

  it('takes each row from the same row last time', () => {
    expect(prefillRows(bench, [s(60, 8), s(60, 7), s(57.5, 8)])).toEqual([s(60, 8), s(60, 7), s(57.5, 8)]);
  });

  it('repeats the last row when fewer sets were checked than the target', () => {
    expect(prefillRows(bench, [s(60, 8), s(62.5, 6)])).toEqual([s(60, 8), s(62.5, 6), s(62.5, 6)]);
  });

  it('keeps an extra set that was checked last time', () => {
    const last = [s(60, 8), s(60, 8), s(60, 8), s(50, 12)];
    expect(prefillRows(bench, last)).toEqual(last);
  });
});
