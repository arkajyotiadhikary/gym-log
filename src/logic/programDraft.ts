import type { DayId, ExerciseId, ProgramId } from './types';

export type DayExerciseDraft = {
  exerciseId: ExerciseId;
  /** ≥ 1 */
  targetSets: number;
  /** ≥ 1 */
  targetReps: number;
  /** ≥ 0 */
  startWeightKg: number;
};

/** id null = a day that is not stored yet. */
export type DayDraft = { id: DayId | null; name: string; exercises: readonly DayExerciseDraft[] };

/** Order in the arrays is the order. Hidden days are not in a draft. id null = a new program. */
export type ProgramDraft = { id: ProgramId | null; name: string; days: readonly DayDraft[] };

export const emptyProgramDraft: ProgramDraft = { id: null, name: '', days: [] };

export const DEFAULT_PROGRAM_NAME = 'Program';

export function defaultDayName(index: number): string {
  return `Day ${index + 1}`;
}

function editDay(draft: ProgramDraft, dayIndex: number, edit: (day: DayDraft) => DayDraft): ProgramDraft {
  return { ...draft, days: draft.days.map((day, i) => (i === dayIndex ? edit(day) : day)) };
}

/** Swaps the item at `index` with its neighbour. Does nothing at either end. */
function moved<T>(items: readonly T[], index: number, by: -1 | 1): readonly T[] {
  const target = index + by;
  const item = items[index];
  const other = items[target];
  if (item === undefined || other === undefined) return items;
  const next = [...items];
  next[index] = other;
  next[target] = item;
  return next;
}

export function renameProgram(draft: ProgramDraft, name: string): ProgramDraft {
  return { ...draft, name };
}

export function addDay(draft: ProgramDraft): ProgramDraft {
  return { ...draft, days: [...draft.days, { id: null, name: '', exercises: [] }] };
}

export function renameDay(draft: ProgramDraft, dayIndex: number, name: string): ProgramDraft {
  return editDay(draft, dayIndex, (day) => ({ ...day, name }));
}

export function moveDay(draft: ProgramDraft, dayIndex: number, by: -1 | 1): ProgramDraft {
  return { ...draft, days: moved(draft.days, dayIndex, by) };
}

export function removeDay(draft: ProgramDraft, dayIndex: number): ProgramDraft {
  return { ...draft, days: draft.days.filter((_, i) => i !== dayIndex) };
}

const START_SETS = 3;
const START_REPS = 8;
const START_WEIGHT_KG = 20;

/** How an exercise starts in a day. A bodyweight exercise starts at 0 kg. */
export function newDayExercise(exercise: { id: ExerciseId; isBodyweight: boolean }): DayExerciseDraft {
  return {
    exerciseId: exercise.id,
    targetSets: START_SETS,
    targetReps: START_REPS,
    startWeightKg: exercise.isBodyweight ? 0 : START_WEIGHT_KG,
  };
}

/** An exercise is in a day once at most: adding it again changes nothing. */
export function addExerciseToDay(draft: ProgramDraft, dayIndex: number, exercise: DayExerciseDraft): ProgramDraft {
  return editDay(draft, dayIndex, (day) =>
    day.exercises.some((e) => e.exerciseId === exercise.exerciseId)
      ? day
      : { ...day, exercises: [...day.exercises, exercise] },
  );
}

export function updateExerciseInDay(
  draft: ProgramDraft,
  dayIndex: number,
  exerciseId: ExerciseId,
  patch: Partial<Omit<DayExerciseDraft, 'exerciseId'>>,
): ProgramDraft {
  return editDay(draft, dayIndex, (day) => ({
    ...day,
    exercises: day.exercises.map((e) => (e.exerciseId === exerciseId ? { ...e, ...patch } : e)),
  }));
}

export function moveExerciseInDay(
  draft: ProgramDraft,
  dayIndex: number,
  exerciseIndex: number,
  by: -1 | 1,
): ProgramDraft {
  return editDay(draft, dayIndex, (day) => ({ ...day, exercises: moved(day.exercises, exerciseIndex, by) }));
}

/** Only unlinks: the exercise and its history stay. */
export function removeExerciseFromDay(draft: ProgramDraft, dayIndex: number, exerciseId: ExerciseId): ProgramDraft {
  return editDay(draft, dayIndex, (day) => ({
    ...day,
    exercises: day.exercises.filter((e) => e.exerciseId !== exerciseId),
  }));
}

/** Drops an exercise from every day. For an exercise that was deleted for good. */
export function removeExerciseEverywhere(draft: ProgramDraft, exerciseId: ExerciseId): ProgramDraft {
  return {
    ...draft,
    days: draft.days.map((day) => ({ ...day, exercises: day.exercises.filter((e) => e.exerciseId !== exerciseId) })),
  };
}

/**
 * Keeps start weights in step when an exercise is switched to or from bodyweight: 0 kg once it
 * is bodyweight, and 20 kg where it was 0 once it is not.
 */
export function applyBodyweightSwitch(draft: ProgramDraft, exerciseId: ExerciseId, isBodyweight: boolean): ProgramDraft {
  return {
    ...draft,
    days: draft.days.map((day) => ({
      ...day,
      exercises: day.exercises.map((e) => {
        if (e.exerciseId !== exerciseId) return e;
        if (isBodyweight) return { ...e, startWeightKg: 0 };
        return e.startWeightKg === 0 ? { ...e, startWeightKg: START_WEIGHT_KG } : e;
      }),
    })),
  };
}

/**
 * The draft as it will be saved: names trimmed, and an empty name replaced by "Program" or
 * "Day n". Returns null for a new program with no name and no days, which is not saved at all.
 */
export function readyToSave(draft: ProgramDraft): ProgramDraft | null {
  const name = draft.name.trim();
  if (draft.id === null && name === '' && draft.days.length === 0) return null;
  return {
    ...draft,
    name: name === '' ? DEFAULT_PROGRAM_NAME : name,
    days: draft.days.map((day, index) => {
      const dayName = day.name.trim();
      return { ...day, name: dayName === '' ? defaultDayName(index) : dayName };
    }),
  };
}

/** What a save does, in storage terms. Shared only between src/logic and src/db. */
export type ProgramSavePlan = {
  /** null = insert the program. */
  programId: ProgramId | null;
  name: string;
  /** The days to keep, in their new order. id null = insert. Each day's links are replaced by `exercises`. */
  days: readonly DayDraft[];
  /** Days removed from the draft that have history: they are hidden. */
  hideDays: readonly DayId[];
  /** Days removed from the draft that have no history: they are deleted. */
  deleteDays: readonly DayId[];
};

/**
 * The single home of "nothing logged is ever erased". A day missing from the draft is hidden if
 * it is in daysWithHistory, else deleted. A link missing from the draft is always deleted
 * (unlinking). No id in daysWithHistory is ever in deleteDays.
 * `current` is the stored program, or null for a new one.
 */
export function planProgramSave(
  current: ProgramDraft | null,
  draft: ProgramDraft,
  daysWithHistory: ReadonlySet<DayId>,
): ProgramSavePlan {
  const kept = new Set(draft.days.map((day) => day.id));
  const removed = (current?.days ?? []).flatMap((day) => (day.id === null || kept.has(day.id) ? [] : [day.id]));
  return {
    programId: draft.id,
    name: draft.name,
    days: draft.days,
    hideDays: removed.filter((id) => daysWithHistory.has(id)),
    deleteDays: removed.filter((id) => !daysWithHistory.has(id)),
  };
}

/**
 * Where every day of a program sits after a save, so the next-day rule still works when the last
 * workout was on a hidden day. Kept days get even positions in their new order. A hidden day gets
 * the odd position just before the kept day that followed it, or after all of them if none did.
 * storedOrder: every stored day that still exists after the save, hidden ones included, in the
 * order before the save. keptOrder: the visible days in their new order; null is a new day.
 */
export function dayPositions(
  storedOrder: readonly DayId[],
  keptOrder: readonly (DayId | null)[],
): { kept: readonly number[]; hidden: ReadonlyMap<DayId, number> } {
  const keptIndex = new Map<DayId, number>();
  keptOrder.forEach((id, index) => {
    if (id !== null) keptIndex.set(id, index);
  });
  const hidden = new Map<DayId, number>();
  storedOrder.forEach((id, at) => {
    if (keptIndex.has(id)) return;
    const following = storedOrder.slice(at + 1).find((later) => keptIndex.has(later));
    const index = following === undefined ? keptOrder.length : (keptIndex.get(following) ?? keptOrder.length);
    hidden.set(id, 2 * index - 1);
  });
  return { kept: keptOrder.map((_, index) => 2 * index), hidden };
}
