import {
  addDay,
  addExerciseToDay,
  applyBodyweightSwitch,
  dayPositions,
  emptyProgramDraft,
  moveDay,
  moveExerciseInDay,
  newDayExercise,
  planProgramSave,
  readyToSave,
  removeDay,
  removeExerciseEverywhere,
  removeExerciseFromDay,
  renameDay,
  renameProgram,
  updateExerciseInDay,
  type DayDraft,
  type ProgramDraft,
} from '../programDraft';
import { nextDay } from '../nextDay';
import type { DayId, DayRef, ExerciseId, ProgramId } from '../types';

const bench = 1 as ExerciseId;
const squat = 2 as ExerciseId;
const link = (exerciseId: ExerciseId) => ({ exerciseId, targetSets: 3, targetReps: 8, startWeightKg: 20 });
const day = (id: number | null, name: string, exercises: DayDraft['exercises'] = []): DayDraft => ({
  id: id as DayId | null,
  name,
  exercises,
});
const stored: ProgramDraft = {
  id: 7 as ProgramId,
  name: 'Push Pull Legs',
  days: [day(1, 'Push', [link(bench)]), day(2, 'Pull'), day(3, 'Legs', [link(squat)])],
};

describe('draft edits', () => {
  test('days are added, renamed, moved and removed without touching the original', () => {
    const draft = renameDay(addDay(renameProgram(emptyProgramDraft, 'Upper/Lower')), 0, 'Upper');
    expect(draft).toEqual({ id: null, name: 'Upper/Lower', days: [day(null, 'Upper')] });
    expect(emptyProgramDraft.days).toEqual([]);

    expect(moveDay(stored, 0, 1).days.map((d) => d.name)).toEqual(['Pull', 'Push', 'Legs']);
    expect(moveDay(stored, 2, -1).days.map((d) => d.name)).toEqual(['Push', 'Legs', 'Pull']);
    expect(removeDay(stored, 1).days.map((d) => d.name)).toEqual(['Push', 'Legs']);
  });

  test('moving past either end changes nothing', () => {
    expect(moveDay(stored, 0, -1)).toEqual(stored);
    expect(moveDay(stored, 2, 1)).toEqual(stored);
  });

  test('an exercise is in a day only once', () => {
    const once = addExerciseToDay(stored, 1, link(bench));
    const twice = addExerciseToDay(once, 1, { ...link(bench), targetSets: 5 });
    expect(twice.days[1]?.exercises).toEqual([link(bench)]);
  });

  test('an exercise in a day is changed, moved and unlinked', () => {
    const two = addExerciseToDay(stored, 0, link(squat));
    expect(updateExerciseInDay(two, 0, squat, { startWeightKg: 62.5 }).days[0]?.exercises).toEqual([
      link(bench),
      { ...link(squat), startWeightKg: 62.5 },
    ]);
    expect(moveExerciseInDay(two, 0, 1, -1).days[0]?.exercises.map((e) => e.exerciseId)).toEqual([squat, bench]);
    expect(removeExerciseFromDay(two, 0, bench).days[0]?.exercises).toEqual([link(squat)]);
  });
});

describe('exercises across the draft', () => {
  test('a new link starts at 3 × 8 with 20 kg, or 0 kg for bodyweight', () => {
    expect(newDayExercise({ id: bench, isBodyweight: false })).toEqual(link(bench));
    expect(newDayExercise({ id: squat, isBodyweight: true })).toEqual({ ...link(squat), startWeightKg: 0 });
  });

  test('a deleted exercise leaves every day', () => {
    const both = addExerciseToDay(stored, 2, link(bench));
    expect(removeExerciseEverywhere(both, bench).days.map((d) => d.exercises)).toEqual([[], [], [link(squat)]]);
  });

  test('switching to bodyweight zeroes the start weight; switching back restores 20 kg only where it was 0', () => {
    const heavy = updateExerciseInDay(addExerciseToDay(stored, 1, link(bench)), 1, bench, { startWeightKg: 10 });
    const asBodyweight = applyBodyweightSwitch(heavy, bench, true);
    expect(asBodyweight.days.map((d) => d.exercises.map((e) => e.startWeightKg))).toEqual([[0], [0], [20]]);

    const weighted = updateExerciseInDay(asBodyweight, 1, bench, { startWeightKg: 5 });
    expect(applyBodyweightSwitch(weighted, bench, false).days.map((d) => d.exercises.map((e) => e.startWeightKg))).toEqual(
      [[20], [5], [20]],
    );
  });
});

describe('readyToSave', () => {
  test('empty names become defaults, and names are trimmed', () => {
    const draft: ProgramDraft = { id: null, name: '  ', days: [day(null, ' Upper '), day(null, '')] };
    expect(readyToSave(draft)).toEqual({ id: null, name: 'Program', days: [day(null, 'Upper'), day(null, 'Day 2')] });
  });

  test('a new program with no name and no days is not saved', () => {
    expect(readyToSave(emptyProgramDraft)).toBeNull();
    expect(readyToSave({ ...emptyProgramDraft, name: ' ' })).toBeNull();
  });

  test('a stored program emptied of everything is still saved', () => {
    expect(readyToSave({ id: 7 as ProgramId, name: '', days: [] })).toEqual({
      id: 7 as ProgramId,
      name: 'Program',
      days: [],
    });
  });
});

describe('planProgramSave', () => {
  const history = new Set([2 as DayId]);

  test('a removed day with history is hidden, one without is deleted', () => {
    const plan = planProgramSave(stored, { ...stored, days: [] }, new Set([1 as DayId, 3 as DayId]));
    expect(plan.hideDays).toEqual([1, 3]);
    expect(plan.deleteDays).toEqual([2]);
  });

  test('a day with history is never deleted', () => {
    const plan = planProgramSave(stored, removeDay(stored, 1), history);
    expect(plan.hideDays).toEqual([2]);
    expect(plan.deleteDays).toEqual([]);
  });

  test('kept days go through in the draft order, new ones included', () => {
    const draft = moveDay(addDay(stored), 3, -1);
    const plan = planProgramSave(stored, draft, history);
    expect(plan.days.map((d) => d.id)).toEqual([1, 2, null, 3]);
    expect(plan.hideDays).toEqual([]);
    expect(plan.deleteDays).toEqual([]);
  });

  test('an unlinked exercise is simply absent from the day, even when the day has history', () => {
    const plan = planProgramSave(stored, removeExerciseFromDay(stored, 0, bench), new Set([1 as DayId]));
    expect(plan.days[0]?.exercises).toEqual([]);
    expect(plan.hideDays).toEqual([]);
  });

  test('a new program has nothing to hide or delete', () => {
    const draft: ProgramDraft = { id: null, name: 'Upper/Lower', days: [day(null, 'Upper'), day(null, 'Lower')] };
    expect(planProgramSave(null, draft, new Set())).toEqual({
      programId: null,
      name: 'Upper/Lower',
      days: draft.days,
      hideDays: [],
      deleteDays: [],
    });
  });
});

describe('dayPositions', () => {
  const [push, pull, legs, arms] = [1, 2, 3, 4] as DayId[] as [DayId, DayId, DayId, DayId];

  /** The day list as stored after a save, for the next-day rule. */
  function stored(storedOrder: readonly DayId[], keptOrder: readonly DayId[]): DayRef[] {
    const { kept, hidden } = dayPositions(storedOrder, keptOrder);
    return [
      ...keptOrder.map((id, index) => ({ id, name: '', position: kept[index] ?? 0, archived: false })),
      ...[...hidden].map(([id, position]) => ({ id, name: '', position, archived: true })),
    ];
  }

  test('after a workout on a day that was then hidden, the day that followed it is next', () => {
    expect(nextDay(stored([push, pull, legs], [pull, legs]), push)).toBe(pull);
    expect(nextDay(stored([push, pull, legs], [push, legs]), pull)).toBe(legs);
  });

  test('a hidden last day wraps around to the first day', () => {
    expect(nextDay(stored([push, pull, legs], [push, pull]), legs)).toBe(push);
  });

  test('a day hidden earlier is placed again when the visible days change', () => {
    // Legs is already hidden. A new day goes in front, so every kept day moves down.
    const { kept, hidden } = dayPositions([push, pull, legs, arms], [null, push, pull, arms]);
    expect(kept).toEqual([0, 2, 4, 6]);
    expect(hidden.get(legs)).toBe(5);
  });

  test('two hidden days in a row both lead to the same next day', () => {
    const days = stored([push, pull, legs, arms], [push, arms]);
    expect(nextDay(days, pull)).toBe(arms);
    expect(nextDay(days, legs)).toBe(arms);
  });
});
