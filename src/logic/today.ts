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
  /** Rows an exercise shows at least, raised by one on each "Add set" tap. */
  readonly minRows: ReadonlyMap<ExerciseId, number>;
  /** Numbers a row keeps after it is unchecked. */
  readonly held: ReadonlyMap<RowKey, SetNumbers>;
};

export const emptyDraft: TodayDraft = { minRows: new Map(), held: new Map() };

export type TodayRow = {
  setIndex: number;
  /** Logged numbers if done; else held, else pre-fill. */
  numbers: SetNumbers;
  done: boolean;
  /** Last time's numbers for this row; a row past them copies the row above. */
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

/** "Add set": one more row. rowsNow = the last row's setIndex + 1, or 0 when there are no rows. */
export function addRow(draft: TodayDraft, exerciseId: ExerciseId, rowsNow: number): TodayDraft {
  const minRows = new Map(draft.minRows);
  minRows.set(exerciseId, rowsNow + 1);
  return { ...draft, minRows };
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

/**
 * baselines: what each row is compared against (last time, or the plan's start numbers).
 * rowFloor: how many rows show even when nothing is logged.
 */
function buildRows(
  exerciseId: ExerciseId,
  baselines: readonly SetNumbers[],
  rowFloor: number,
  logged: readonly LoggedSet[],
  draft: TodayDraft,
): TodayRow[] {
  const mine = new Map<number, SetNumbers>();
  for (const set of logged) {
    if (set.exerciseId === exerciseId) mine.set(set.setIndex, set.numbers);
  }
  const highestLogged = Math.max(-1, ...mine.keys());
  let highestHeld = -1;
  for (const key of draft.held.keys()) {
    const [heldExercise, heldIndex] = key.split(':').map(Number);
    if (heldExercise === exerciseId && heldIndex !== undefined) highestHeld = Math.max(highestHeld, heldIndex);
  }
  // An unchecked row stays (held), and "Add set" always adds exactly one (minRows).
  const count = Math.max(
    rowFloor,
    highestLogged + 1,
    highestHeld + 1,
    draft.minRows.get(exerciseId) ?? 0,
  );

  const rows: TodayRow[] = [];
  for (let i = 0; i < count; i++) {
    const loggedNumbers = mine.get(i);
    const heldNumbers = draft.held.get(rowKey(exerciseId, i));
    // A row past the baselines copies the row above it; that copy is also its baseline.
    const baseline = baselines[i] ?? rows[rows.length - 1]?.numbers ?? loggedNumbers ?? heldNumbers;
    if (baseline === undefined) continue; // an unlogged row with nothing to copy from
    const numbers = loggedNumbers ?? heldNumbers ?? baseline;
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
    const prefill = prefillRows(p, last);
    return {
      exerciseId: p.exerciseId,
      name: p.name,
      isBodyweight: p.isBodyweight,
      inPlan: true,
      rows: buildRows(p.exerciseId, prefill, prefill.length, workout.logged, draft),
    };
  });
  const offPlan = workout.offPlan.map((e): TodayExercise => {
    const last = lastTime(workout.history.get(e.exerciseId) ?? NO_HISTORY);
    return {
      exerciseId: e.exerciseId,
      name: e.name,
      isBodyweight: e.isBodyweight,
      inPlan: false,
      // Compared against last time, but with no row floor: an exercise that left the day shows
      // its logged sets and asks for no more.
      rows: buildRows(e.exerciseId, last, 0, workout.logged, draft).map((row) =>
        // With no last time there is nothing to beat.
        last.length === 0 ? { ...row, delta: null } : row,
      ),
    };
  });
  return [...fromPlan, ...offPlan];
}

/**
 * Joins the stored workout with the unsaved draft. This is the only place the two meet.
 * Rows per exercise = the largest of: pre-fill length (0 for off-plan exercises), highest logged setIndex + 1,
 * highest held setIndex + 1, and draft.minRows.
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
