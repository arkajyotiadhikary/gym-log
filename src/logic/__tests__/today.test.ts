import { addRow, buildTodayView, emptyDraft, holdNumbers, type ReadyToday } from '../today';
import { day, exId, history, logged, planned, s, workout } from './fixtures';

const push = day(1, 'Push', 0);
const pull = day(2, 'Pull', 1);

const ready = (over: Parameters<typeof workout>[0] = {}): ReadyToday => ({
  kind: 'ready',
  workout: workout(over),
  programName: 'Push Pull Legs',
  dayNumber: 1,
  dayCount: 2,
  pickerDays: [push, pull],
});

describe('buildTodayView', () => {
  it('pre-fills every row from the starting weight when there is no history', () => {
    const view = buildTodayView(ready(), emptyDraft);
    expect(view.dayName).toBe('Push');
    expect(view.progress).toEqual({ done: 0, total: 3 });
    expect(view.exercises[0]?.rows[0]).toEqual({
      setIndex: 0,
      numbers: s(20, 8),
      done: false,
      baseline: s(20, 8),
      delta: null,
    });
  });

  it('pre-fills from last time', () => {
    const view = buildTodayView(
      ready({ history: history([[1, { inLastSessionOfDay: [s(60, 8), s(60, 7), s(60, 6)] }]]) }),
      emptyDraft,
    );
    expect(view.exercises[0]?.rows.map((r) => r.numbers)).toEqual([s(60, 8), s(60, 7), s(60, 6)]);
  });

  it('marks a logged set done with its own numbers and a delta against the pre-fill', () => {
    const view = buildTodayView(
      ready({
        history: history([[1, { inLastSessionOfDay: [s(60, 8), s(60, 8), s(60, 8)] }]]),
        logged: [logged(1, 0, s(62.5, 8)), logged(1, 1, s(60, 9))],
      }),
      emptyDraft,
    );
    const rows = view.exercises[0]?.rows ?? [];
    expect(rows[0]).toMatchObject({ done: true, numbers: s(62.5, 8), delta: { kind: 'kg', amount: 2.5 } });
    expect(rows[1]).toMatchObject({ done: true, numbers: s(60, 9), delta: { kind: 'reps', amount: 1 } });
    expect(rows[2]).toMatchObject({ done: false, numbers: s(60, 8), delta: null });
    expect(view.progress).toEqual({ done: 2, total: 3 });
  });

  it('adds a row that copies the row above, and that copy is its baseline', () => {
    const data = ready({ logged: [logged(1, 2, s(25, 8))] });
    const view = buildTodayView(data, addRow(emptyDraft, exId(1), 3));
    const rows = view.exercises[0]?.rows ?? [];
    expect(rows).toHaveLength(4);
    expect(rows[3]).toMatchObject({ setIndex: 3, done: false, numbers: s(25, 8), baseline: s(25, 8) });
  });

  it('does not grow again when an added row gets logged', () => {
    const draft = addRow(emptyDraft, exId(1), 3);
    const view = buildTodayView(ready({ logged: [logged(1, 3, s(20, 8))] }), draft);
    expect(view.exercises[0]?.rows).toHaveLength(4);
  });

  it('keeps a logged extra row when the draft is gone (after a reload)', () => {
    const view = buildTodayView(ready({ logged: [logged(1, 3, s(20, 8))] }), emptyDraft);
    expect(view.exercises[0]?.rows).toHaveLength(4);
    expect(view.exercises[0]?.rows[3]?.done).toBe(true);
  });

  it('adds exactly one row after a reload that kept a logged extra row', () => {
    const data = ready({ logged: [logged(1, 3, s(20, 8))] });
    expect(buildTodayView(data, addRow(emptyDraft, exId(1), 4)).exercises[0]?.rows).toHaveLength(5);
  });

  it('keeps an extra row that was unchecked, with its numbers', () => {
    const draft = holdNumbers(emptyDraft, exId(1), 3, s(25, 8));
    const rows = buildTodayView(ready(), draft).exercises[0]?.rows ?? [];
    expect(rows).toHaveLength(4);
    expect(rows[3]).toMatchObject({ done: false, numbers: s(25, 8) });
  });

  it('asks for no more sets of an exercise that left the day', () => {
    const view = buildTodayView(
      ready({
        offPlan: [{ exerciseId: exId(7), name: 'Deadlift', isBodyweight: false }],
        history: history([[7, { inLastSessionOfExercise: [s(100, 5), s(100, 5), s(100, 5)] }]]),
        logged: [logged(7, 0, s(100, 5))],
      }),
      emptyDraft,
    );
    expect(view.exercises[1]?.rows).toHaveLength(1);
    expect(view.progress).toEqual({ done: 1, total: 4 });
  });

  it('keeps the numbers of a row that was unchecked', () => {
    const draft = holdNumbers(emptyDraft, exId(1), 0, s(22.5, 8));
    const row = buildTodayView(ready(), draft).exercises[0]?.rows[0];
    expect(row).toMatchObject({ done: false, numbers: s(22.5, 8), baseline: s(20, 8) });
  });

  it('still shows a logged set whose exercise left the day', () => {
    const view = buildTodayView(
      ready({
        offPlan: [{ exerciseId: exId(7), name: 'Deadlift', isBodyweight: false }],
        logged: [logged(7, 0, s(100, 5)), logged(7, 1, s(100, 5))],
      }),
      emptyDraft,
    );
    const deadlift = view.exercises[1];
    expect(deadlift).toMatchObject({ name: 'Deadlift', inPlan: false });
    expect(deadlift?.rows.map((r) => r.done)).toEqual([true, true]);
    expect(view.progress).toEqual({ done: 2, total: 5 });
  });

  it('marks the shown day in the picker', () => {
    const view = buildTodayView(ready(), emptyDraft);
    expect(view.pickerDays).toEqual([
      { id: push.id, name: 'Push', isShown: true },
      { id: pull.id, name: 'Pull', isShown: false },
    ]);
  });

  it('shows an empty day', () => {
    const view = buildTodayView(ready({ plan: [] }), emptyDraft);
    expect(view.exercises).toEqual([]);
    expect(view.progress).toEqual({ done: 0, total: 0 });
  });

  it('leaves the planned exercises in plan order', () => {
    const view = buildTodayView(
      ready({ plan: [planned(2, 'Overhead press'), planned(1, 'Bench press')] }),
      emptyDraft,
    );
    expect(view.exercises.map((e) => e.name)).toEqual(['Overhead press', 'Bench press']);
  });
});
