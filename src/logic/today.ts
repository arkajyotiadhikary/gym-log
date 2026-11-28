import { delta, type Delta } from './delta';
import { lastTime, prefillRows } from './lastTime';
import type {
  DayId,
  DayRef,
  ExerciseHistory,
  ExerciseId,
  ExerciseRef,
  LoggedSet,
  PlannedExercise,
  ProgramId,
  SessionId,
  SetNumbers,
} from './types';

export type TodayData =
  | { kind: 'noActiveProgram' }
  | { kind: 'noDays'; programId: ProgramId; programName: string }
  | ReadyToday;

/** The workout itself, from storage. The summary and the view are both built from it. */
export type TodayWorkout = {
  /** The open session, if any. */
  sessionId: SessionId | null;
  /** The open session's day, else the next day of the active program. */
  day: DayRef;
  /** The shown day's exercises, by position. */
  plan: readonly PlannedExercise[];
  /** Exercises with logged sets in the open session that are not in the plan. */
  offPlan: readonly ExerciseRef[];
  /** Covers plan and offPlan. */
  history: ReadonlyMap<ExerciseId, ExerciseHistory>;
  /** The open session's checked sets. */
  logged: readonly LoggedSet[];
};

export type ReadyToday = {
  kind: 'ready';
  workout: TodayWorkout;
  /** The shown day's program. */
  programName: string;
  /** 1-based among that program's visible days; null if the day is hidden. */
  dayNumber: number | null;
  dayCount: number;
  /** Visible days of the active program, by position. */
  pickerDays: readonly DayRef[];
};

/** `${exerciseId}:${setIndex}` */
export type RowKey = `${number}:${number}`;

/** The part of the workout that is not stored: it lives in the screen and is lost on reload. */
export type TodayDraft = {
  /** "Add set" taps per exercise: rows beyond the pre-filled ones. */
  readonly addedRows: ReadonlyMap<ExerciseId, number>;
  /** Numbers a row keeps after it is unchecked. */
  readonly held: ReadonlyMap<RowKey, SetNumbers>;
};

export const emptyDraft: TodayDraft = { addedRows: new Map(), held: new Map() };

export type TodayRow = {
  setIndex: number;
  /** Logged numbers if done; else held, else pre-fill. */
  numbers: SetNumbers;
  done: boolean;
  /** The row's pre-fill numbers, always. */
  baseline: SetNumbers;
  /** Set when numbers beat baseline. */
  delta: Delta | null;
};

export type TodayExercise = {
  exerciseId: ExerciseId;
  name: string;
  isBodyweight: boolean;
  /** False for exercises that left the day but still have logged sets; listed after the plan. */
  inPlan: boolean;
  rows: readonly TodayRow[];
};

export type TodayView = {
  sessionId: SessionId | null;
  dayId: DayId;
  dayName: string;
  programName: string;
  dayNumber: number | null;
  dayCount: number;
  pickerDays: readonly { id: DayId; name: string; isShown: boolean }[];
  exercises: readonly TodayExercise[];
  progress: { done: number; total: number };
};

function rowKey(exerciseId: ExerciseId, setIndex: number): RowKey {
  return `${exerciseId}:${setIndex}`;
}

export function addRow(draft: TodayDraft, exerciseId: ExerciseId): TodayDraft {
  const addedRows = new Map(draft.addedRows);
  addedRows.set(exerciseId, (addedRows.get(exerciseId) ?? 0) + 1);
  return { ...draft, addedRows };
}

export function holdNumbers(
  draft: TodayDraft,
  exerciseId: ExerciseId,
  setIndex: number,
  n: SetNumbers,
): TodayDraft {
  const held = new Map(draft.held);
  held.set(rowKey(exerciseId, setIndex), n);
  return { ...draft, held };
}

const NO_HISTORY: ExerciseHistory = { inLastSessionOfDay: [], inLastSessionOfExercise: [] };

function buildRows(
  exerciseId: ExerciseId,
  prefill: readonly SetNumbers[],
  logged: readonly LoggedSet[],
  draft: TodayDraft,
): TodayRow[] {
  const mine = new Map<number, SetNumbers>();
  for (const set of logged) {
    if (set.exerciseId === exerciseId) mine.set(set.setIndex, set.numbers);
  }
  const highestLogged = Math.max(-1, ...mine.keys());
  const added = draft.addedRows.get(exerciseId) ?? 0;
  const count = Math.max(prefill.length + added, highestLogged + 1);

  const rows: TodayRow[] = [];
  for (let i = 0; i < count; i++) {
    const loggedNumbers = mine.get(i);
    // A row past the pre-fill copies the row above it; that copy is also its baseline.
    const baseline = prefill[i] ?? rows[rows.length - 1]?.numbers ?? loggedNumbers;
    if (baseline === undefined) continue; // an unlogged row with nothing to copy from
    const numbers = loggedNumbers ?? draft.held.get(rowKey(exerciseId, i)) ?? baseline;
    rows.push({
      setIndex: i,
      numbers,
      done: loggedNumbers !== undefined,
      baseline,
      delta: delta(numbers, baseline),
    });
  }
  return rows;
}

/** The workout's exercises with their rows: the plan first, then off-plan exercises. */
export function buildExercises(workout: TodayWorkout, draft: TodayDraft): TodayExercise[] {
  const fromPlan = workout.plan.map((p): TodayExercise => {
    const last = lastTime(workout.history.get(p.exerciseId) ?? NO_HISTORY);
    return {
      exerciseId: p.exerciseId,
      name: p.name,
      isBodyweight: p.isBodyweight,
      inPlan: true,
      rows: buildRows(p.exerciseId, prefillRows(p, last), workout.logged, draft),
    };
  });
  const offPlan = workout.offPlan.map((e): TodayExercise => {
    const last = lastTime(workout.history.get(e.exerciseId) ?? NO_HISTORY);
    return {
      exerciseId: e.exerciseId,
      name: e.name,
      isBodyweight: e.isBodyweight,
      inPlan: false,
      rows: buildRows(e.exerciseId, last, workout.logged, draft),
    };
  });
  return [...fromPlan, ...offPlan];
}

/**
 * Joins the stored workout with the unsaved draft. This is the only place the two meet.
 * Rows per exercise = max(pre-fill length + draft.addedRows, highest logged setIndex + 1).
 */
export function buildTodayView(data: ReadyToday, draft: TodayDraft): TodayView {
  const { workout } = data;
  const exercises = buildExercises(workout, draft);
  const rows = exercises.flatMap((e) => e.rows);
  return {
    sessionId: workout.sessionId,
    dayId: workout.day.id,
    dayName: workout.day.name,
    programName: data.programName,
    dayNumber: data.dayNumber,
    dayCount: data.dayCount,
    pickerDays: data.pickerDays.map((d) => ({ id: d.id, name: d.name, isShown: d.id === workout.day.id })),
    exercises,
    progress: { done: rows.filter((r) => r.done).length, total: rows.length },
  };
}
