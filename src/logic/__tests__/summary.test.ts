import { summarize } from '../summary';
import { dayId, exId, history, logged, planned, s, workout } from './fixtures';

const pull = { id: dayId(2), name: 'Pull' };

describe('summarize', () => {
  it('counts sets and kilos moved; bodyweight sets add nothing', () => {
    const summary = summarize(
      workout({
        plan: [planned(1, 'Bench press'), planned(2, 'Pull-up', { isBodyweight: true, startWeightKg: 0 })],
        logged: [logged(1, 0, s(20, 8)), logged(1, 1, s(20, 8)), logged(2, 0, s(0, 10))],
      }),
      pull,
    );
    expect(summary).toMatchObject({ dayName: 'Push', setsDone: 3, totalKg: 320, nextDay: pull });
  });

  it('lists the best improved set per exercise: highest weight, then reps', () => {
    const summary = summarize(
      workout({
        plan: [planned(1, 'Bench press'), planned(2, 'Overhead press')],
        history: history([
          [1, { inLastSessionOfDay: [s(60, 8), s(60, 8), s(60, 8)] }],
          [2, { inLastSessionOfDay: [s(35, 8), s(35, 8), s(35, 8)] }],
        ]),
        logged: [
          logged(1, 0, s(62.5, 6)),
          logged(1, 1, s(62.5, 8)),
          logged(1, 2, s(60, 9)),
          logged(2, 0, s(35, 8)),
        ],
      }),
      pull,
    );
    expect(summary.improvements).toEqual([
      { exerciseId: exId(1), name: 'Bench press', best: s(62.5, 8), delta: { kind: 'kg', amount: 2.5 } },
    ]);
  });

  it('compares an exercise that left the day against its last time, not its own first set', () => {
    const summary = summarize(
      workout({
        plan: [],
        offPlan: [{ exerciseId: exId(1), name: 'Bench press', isBodyweight: false }],
        history: history([[1, { inLastSessionOfExercise: [s(70, 8), s(70, 8), s(70, 8)] }]]),
        logged: [logged(1, 0, s(60, 8)), logged(1, 1, s(62.5, 8))],
      }),
      pull,
    );
    expect(summary.improvements).toEqual([]);
  });

  it('has no improvements when nothing beat last time', () => {
    const summary = summarize(workout({ logged: [logged(1, 0, s(20, 8))] }), null);
    expect(summary.improvements).toEqual([]);
    expect(summary.nextDay).toBeNull();
  });
});
