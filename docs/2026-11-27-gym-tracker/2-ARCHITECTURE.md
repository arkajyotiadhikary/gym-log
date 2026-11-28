# ARCHITECTURE: Personal gym tracker (Android, v1)

This document shows the big picture: which modules exist, what each owns, the contracts between them, the data that persists, and what crosses a boundary. Data models, endpoints and their payloads are written in full, because a wrong data model or a wrong API is expensive to fix once built. What happens inside a module is not, because the implementation agents are capable and badly written code behind a good boundary is cheap to fix. Every paragraph passes one test: would an implementation agent plausibly choose differently without it? If not, it is not here.

## Goal

A workout logging app for one person on an Android phone, used mid-workout between sets. "The app remembers for me": it opens on the next day of the split with every set pre-filled from last time, so logging a set is one tap. v1 has three screens: Today, Programs and Progress. A different number is a quick +/- stepper, never a keyboard, and an unfinished workout resumes when the app reopens. Offline, kg, light and dark, no accounts; Today matches `docs/prototype-today.html`. It is built in four milestones and runs in the browser (Expo web) for testing only; the code stays Android-ready and the phone install is outside this run. This document is the "short plan" the concept asks for.

## Biggest problems

- **The workout in progress is only partly stored.** A SetLog row exists only for a checked set (decision "Data model changes"). But the screen also shows unchecked pre-filled rows, rows added with "Add set", and the day that was picked. Constraint: the Today view must be built from stored rows plus a small unsaved draft, joined in one pure function. Nothing else may hold workout state.
- **Two screens write the same plan.** Programs can edit, hide or switch away from the day that Today is logging right now. Constraint: Today rebuilds its view every time it gets focus. A logged set never disappears from view, even if its exercise has left the day. "Has history" must count the open session too, once it has a checked set.
- **The browser is the only test device.** On web, expo-sqlite needs a wasm asset and two response headers. It cannot run exclusive transactions, and nobody knows yet if data survives a page reload (read: ground.md). Constraint: web setup lives in `metro.config.js` and the root layout only. Screens and rules have no web-only code paths. Every transaction uses `withTransactionAsync`.

## Usage (caller's view)

**Quickstart.** Screens get the database handle from `useDb()`, which `src/db` owns; nothing outside `src/db` imports `expo-sqlite`. They call async functions in `src/db/`, which return domain types defined in `src/logic/`. They never write SQL. Pure rules in `src/logic/` take plain values and return plain values, so Jest can test them with no database. `@/` maps to `src/` through tsconfig `paths` (inferred: Expo supports this natively).

```tsx
// app/_layout.tsx — the only place the database is opened
import { DatabaseProvider } from '@/db/database';

<DatabaseProvider>
  <Stack screenOptions={{ headerShown: false }} />
</DatabaseProvider>
```

**Call site 1: the Today screen's hook.** This is the only place where stored data and the unsaved draft meet.

```tsx
// src/ui/today/useToday.ts (new)
import { useDb } from '@/db/database';
import { useFocusEffect } from 'expo-router';
import { loadToday, logSet, unlogSet, switchDay, finishWorkout } from '@/db/workout';
import { buildTodayView, emptyDraft, type TodayData, type TodayDraft } from '@/logic/today';
import type { WorkoutSummary } from '@/logic/summary';
import { tick } from '@/ui/haptics';

const db = useDb();
const [data, setData] = useState<TodayData | null>(null);
const [draft, setDraft] = useState<TodayDraft>(emptyDraft);
const [summary, setSummary] = useState<WorkoutSummary | null>(null);
useFocusEffect(useCallback(() => { loadToday(db).then(setData); }, [db]));

const view = data?.kind === 'ready' ? buildTodayView(data, draft) : null;
// view.dayName === 'Push'; view.progress === { done: 3, total: 15 }
// view.exercises[0].rows[0] ===
//   { setIndex: 0, numbers: { weightKg: 60, reps: 8 }, done: false,
//     baseline: { weightKg: 60, reps: 8 }, delta: null }

async function check(ex: TodayExercise, row: TodayRow) {
  tick();
  await logSet(db, { dayId: view!.dayId, set: { exerciseId: ex.exerciseId, setIndex: row.setIndex, numbers: row.numbers } });
  setData(await loadToday(db));
}
async function uncheck(ex: TodayExercise, row: TodayRow) {
  await unlogSet(db, { exerciseId: ex.exerciseId, setIndex: row.setIndex });
  setDraft(holdNumbers(draft, ex.exerciseId, row.setIndex, row.numbers)); // the row keeps its numbers
  setData(await loadToday(db));
}
async function finish() {
  const result = await finishWorkout(db);
  // { kind: 'finished', summary: { dayName: 'Push', setsDone: 15, totalKg: 7240,
  //   improvements: [{ exerciseId, name: 'Bench press', best: { weightKg: 62.5, reps: 8 },
  //                    delta: { kind: 'kg', amount: 2.5 } }],
  //   nextDay: { id, name: 'Pull' } } }
  // or { kind: 'discarded' } when nothing was checked
  setDraft(emptyDraft);
  if (result.kind === 'finished') setSummary(result.summary);
  setData(await loadToday(db));          // already shows Pull; "Start Pull" just clears the summary
}
```

**Call site 2: the program editor.** It edits a draft of the whole program in memory and saves once when the user leaves.

```tsx
// app/(tabs)/programs/[programId].tsx
import { loadProgramEditor, saveProgram, setActiveProgram } from '@/db/programs';
import { createExercise } from '@/db/exercises';

const { draft, exercises } = await loadProgramEditor(db, programId);   // programId: ProgramId | null (new)
const bench = await createExercise(db, { name: 'Bench press', isBodyweight: false });
// returns the existing "Bench press" (and un-hides it) if the name is already taken
const next = addExerciseToDay(draft, 0, { exerciseId: bench.id, targetSets: 3, targetReps: 8, startWeightKg: 20 });
const saved = await saveProgram(db, next);
// { programId, hiddenDayNames: ['Arms'] }  ← days the user deleted that had history, so they were hidden
await setActiveProgram(db, saved.programId);
```

**Call site 3: Progress, and the required unit tests.**

```tsx
// app/(tabs)/progress/[exerciseId].tsx
import { getExerciseProgress } from '@/db/progress';
const p = await getExerciseProgress(db, exerciseId);
// { exercise: { id, name: 'Pull-up', isBodyweight: true, archived: false },
//   metric: 'mostReps', points: [{ sessionId, at: 1764300000000, value: 10 }, ...],
//   sessions: [{ sessionId, finishedAt, programName: 'Push Pull Legs', dayName: 'Pull',
//                sets: [{ weightKg: 0, reps: 10 }, { weightKg: 0, reps: 8 }] }, ...] }

// src/logic/__tests__/nextDay.test.ts
import { nextDay } from '@/logic/nextDay';
expect(nextDay([push, pull, legs], legs.id)).toBe(push.id);      // wraps around
expect(nextDay([push, pullHidden, legs], pullHidden.id)).toBe(legs.id);

// src/logic/__tests__/lastTime.test.ts
import { lastTime, prefillRows } from '@/logic/lastTime';
expect(lastTime({ inLastSessionOfDay: [], inLastSessionOfExercise: [s(60, 8)] })).toEqual([s(60, 8)]);
expect(prefillRows(benchPlan /* targetSets 3, 20 kg × 8 */, [])).toEqual([s(20, 8), s(20, 8), s(20, 8)]);
```

## Shape

```mermaid
flowchart LR
  app["app/ (routes, thin)"] --> ui["src/ui (theme, atoms, per-tab components and hooks)"]
  app --> db["src/db (SQL, migrations, seed)"]
  ui --> db
  ui --> logic["src/logic (types and rules, no React, no Expo)"]
  app --> logic
  db --> logic
  db --> sqlite[("expo-sqlite")]
```

### Data model

Six tables, as in the request, with the additions from decision "Data model changes". All timestamps are `INTEGER` milliseconds since epoch (`Date.now()`). `PRAGMA foreign_keys = ON` is set in `migrate`, because SQLite ignores foreign keys without it, so the cascades below would silently do nothing. Schema versions are tracked with `PRAGMA user_version` (decision "Data layer and test approach").

```mermaid
erDiagram
  Program ||--o{ ProgramDay : "has, ordered"
  ProgramDay ||--o{ DayExercise : "lists, ordered"
  Exercise ||--o{ DayExercise : "planned as"
  ProgramDay ||--o{ Session : "logged as"
  Session ||--o{ SetLog : "holds checked sets"
  Exercise ||--o{ SetLog : "shared history"
```

**Exercise**

| Column | Type | Notes |
|---|---|---|
| id | INTEGER PRIMARY KEY | |
| name | TEXT NOT NULL UNIQUE COLLATE NOCASE | (new constraint) One "Bench press" in the whole app. Hidden rows count too, so re-creating a hidden name un-hides it. |
| isBodyweight | INTEGER NOT NULL CHECK (0,1) | Picks the chart metric (most reps) and the default start weight (0). It is not the same thing as a set's weight 0. |
| archivedAt | INTEGER NULL | (new) Set means hidden from pickers. Hidden exercises still appear in Progress and in days that already list them. |

**Program**

| Column | Type | Notes |
|---|---|---|
| id | INTEGER PRIMARY KEY | |
| name | TEXT NOT NULL | |
| isActive | INTEGER NOT NULL DEFAULT 0 CHECK (0,1) | `CREATE UNIQUE INDEX program_one_active ON Program(isActive) WHERE isActive = 1`. At most one is active (ran: sqlite3 3.51, the second active insert fails). Zero active is valid: Today shows an empty state. |
| archivedAt | INTEGER NULL | (new) An archived program is never active. |

**ProgramDay**

| Column | Type | Notes |
|---|---|---|
| id | INTEGER PRIMARY KEY | |
| programId | INTEGER NOT NULL REFERENCES Program ON DELETE CASCADE | |
| name | TEXT NOT NULL | |
| position | INTEGER NOT NULL | The request's `order`, renamed because ORDER is an SQL keyword. Hidden days keep their old position, so the next-day rule can still place them. |
| archivedAt | INTEGER NULL | (new) |

**DayExercise**

| Column | Type | Notes |
|---|---|---|
| dayId | INTEGER NOT NULL REFERENCES ProgramDay ON DELETE CASCADE | |
| exerciseId | INTEGER NOT NULL REFERENCES Exercise ON DELETE CASCADE | Cascade only matters for an exercise with no history. One with history is never deleted. |
| position | INTEGER NOT NULL | The request's `order`. |
| targetSets | INTEGER NOT NULL CHECK (≥ 1) | |
| targetReps | INTEGER NOT NULL CHECK (≥ 1) | Also the reps used to pre-fill the first session. |
| startWeightKg | REAL NOT NULL CHECK (≥ 0) | (new) NOT NULL instead of the decision's "optional": the editor always writes it (20 or 0). This removes a null branch from pre-fill. |
| | | `PRIMARY KEY (dayId, exerciseId)`: an exercise appears once per day. Without this, two rows would clash on SetLog's unique key. No separate id: nothing refers to one. |

**Session**

| Column | Type | Notes |
|---|---|---|
| id | INTEGER PRIMARY KEY | |
| dayId | INTEGER NOT NULL REFERENCES ProgramDay ON DELETE RESTRICT | Days with sessions are only ever hidden. |
| programName | TEXT NOT NULL | (new) Copy taken at creation and refreshed at finish. |
| dayName | TEXT NOT NULL | (new) Same rule. |
| startedAt | INTEGER NOT NULL | Set when the row is created. |
| finishedAt | INTEGER NULL | NULL means this is the open workout. `CREATE UNIQUE INDEX session_one_open ON Session(finishedAt IS NULL) WHERE finishedAt IS NULL`: at most one open session (ran: sqlite3 3.51, the second open insert fails). Plus `INDEX (dayId, finishedAt)`. |

**SetLog**

| Column | Type | Notes |
|---|---|---|
| id | INTEGER PRIMARY KEY | |
| sessionId | INTEGER NOT NULL REFERENCES Session ON DELETE CASCADE | A discarded workout takes its rows with it. |
| exerciseId | INTEGER NOT NULL REFERENCES Exercise ON DELETE RESTRICT | Plus `INDEX (exerciseId)`. |
| setIndex | INTEGER NOT NULL CHECK (≥ 0) | The row the set was logged on. Gaps are allowed (set 1 and set 3 checked). Readers sort by it and use rank, never the raw value. |
| weightKg | REAL NOT NULL CHECK (≥ 0) | 0 means bodyweight, shown as "BW". Every value the app can produce is a multiple of 0.5, and binary floats hold those exactly. No integer-grams column is needed. |
| reps | INTEGER NOT NULL CHECK (≥ 1) | |
| completedAt | INTEGER NOT NULL | Time of the first check. |
| | | `UNIQUE(sessionId, exerciseId, setIndex)`. `logSet` upserts on this key, so a double tap is harmless. |

**Derived, never stored.** These are computed on read: the next day, last time, deltas, totals, the top set, and "has history". The prototype's `store.next` (read: prototype line 245) is deliberately not carried over.
- A day or program **has history** when a finished session points at it, or the open one does and has a checked set. An open session with nothing checked is only a remembered day pick; it is dropped when its day or program is removed.
- An exercise has history when any SetLog row points at it.

**Who owns each moving part**

| Part | Created / written by | Read by | Removed by |
|---|---|---|---|
| Exercise | `src/db/exercises`, seed migration | everything | `deleteExercise`, and only when it has no SetLog |
| Program, ProgramDay, DayExercise | `src/db/programs` (`saveProgram`, `setActiveProgram`, `deleteProgram`), seed migration | `src/db/workout`, `src/db/progress`, the editor | `saveProgram` / `deleteProgram`, following `planProgramSave`. A day or program with history is never removed. |
| Session | `logSet` or `switchDay` (lazily, when none is open) | `src/db/workout`, `src/db/progress` | `finishWorkout`, only when it holds no SetLog |
| SetLog | `logSet` | `src/db/workout`, `src/db/progress` | `unlogSet`, or cascade from a discarded Session |
| TodayDraft (in memory) | Today hook ("Add set", uncheck) | `buildTodayView` | Cleared on finish and on day switch. Lost on reload. |
| WorkoutSummary (in memory) | `finishWorkout` result | Today screen | The "Start ‹next day›" tap |

The seed is migration 2: the prototype's Push Pull Legs program (read: prototype lines 120–134). Each exercise gets `targetSets` 3, `targetReps` and `startWeightKg` from the prototype, and Pull-up is `isBodyweight`. The program is active. It runs once, so emptying the app never re-seeds it. Migration 3 (added after the first phone test) adds the well-known programs of `src/logic/programLibrary.ts`, none of them active, reusing exercises that already exist under the same name.

### Modules

| Module | Owns | Depends on | Exposes |
|---|---|---|---|
| `src/logic/` (new) | All domain types and branded ids. Every rule: last time, pre-fill, next day, delta tag, summary, progress series, the program-save diff, and number formatting ("BW", "+2.5 kg"). | nothing (no React, no Expo imports) | The types and pure functions under Contracts. Jest tests live in `src/logic/__tests__/` (jest-expo preset, decision "Data layer and test approach"). |
| `src/db/` (new) | The schema, migrations, seed, every SQL statement, and every transaction. It also decides, inside each command, whether a removal becomes a delete or a hide. | `src/logic` (types, `planProgramSave`, `summarize`, `nextDay`, `progressSeries`), expo-sqlite (the only module that imports it) | `database.ts`, `workout.ts`, `programs.ts`, `exercises.ts`, `progress.ts`, `errors.ts` (below). |
| `src/ui/` (new) | Theme tokens from the prototype (light and dark), shared atoms (Stepper, Sheet on React Native's `Modal`, CheckButton, LineChart on react-native-svg), `haptics.tick()`. Under `src/ui/today/`, `programs/` and `progress/`: each tab's components and its hook. | `src/logic`, `src/db`, expo-haptics, react-native-svg | Components and hooks (`useToday` and similar). `tick()` is the one place a platform difference may be handled. |
| `app/` (new) | Routes only: fonts, provider, tabs, stacks. | `src/ui`, `src/db`, `src/logic` | The routes under Contracts. |
| `metro.config.js` (new) | Web-only build setup: `resolver.assetExts.push('wasm')`, plus the `Cross-Origin-Embedder-Policy: credentialless` and `Cross-Origin-Opener-Policy: same-origin` headers on the dev server through `server.enhanceMiddleware`. | Metro | nothing |

Why some boundaries sit where they do:

- **`buildTodayView` is called by the screen, not by `src/db`.** It is the one function that joins stored data with the unsaved draft. The draft is screen state, and decision "Data model changes" forbids persisting it. Every other composition (summary, next day, progress series) happens inside `src/db`, so screens get finished answers.
- **`src/logic` imports nothing from React or Expo.** That keeps the required tests fast and pure (decision "Data layer and test approach"). It also means `src/db` can test-run `planProgramSave` without a database.
- **`app/` stays thin.** Expo-router treats every file under `app/` as a route (inferred), so helpers and hooks go in `src/ui/<tab>/`. Without this rule, helpers would show up as routes.
- **Haptics goes through `src/ui/haptics.ts` only.** Haptics cannot be felt in the browser. Screens stay free of web branches (decision "How the app gets on the phone").

### Contracts

#### Routes (expo-router, decision "Navigation and folder structure")

| File | Path | Params | Screen |
|---|---|---|---|
| `app/_layout.tsx` | — | — | Loads bundled Barlow and Barlow Condensed fonts. Wraps the app in `<DatabaseProvider>`. Applies the system light or dark theme. |
| `app/(tabs)/_layout.tsx` | — | — | Bottom tabs: Today, Programs, Progress. |
| `app/(tabs)/index.tsx` | `/` | — | Today. It holds the workout view, the day-picker sheet, the set-editor sheet, and the summary that replaces the view after Finish. |
| `app/(tabs)/programs/_layout.tsx` | — | — | Stack for the Programs tab. |
| `app/(tabs)/programs/index.tsx` | `/programs` | — | Program list: switch the active program, create, delete. |
| `app/(tabs)/programs/[programId].tsx` | `/programs/:programId` | `programId`: a positive integer, or the literal `new`. Parsed at the screen edge into `ProgramId \| null`. | Program editor. It saves on leave with `saveProgram`. |
| `app/(tabs)/progress/_layout.tsx` | — | — | Stack for the Progress tab. |
| `app/(tabs)/progress/index.tsx` | `/progress` | — | Exercise list. |
| `app/(tabs)/progress/[exerciseId].tsx` | `/progress/:exerciseId` | `exerciseId`: a positive integer | Line chart plus past sessions. |

Today and Progress reload their data on every tab focus (`useFocusEffect`). That is the only way edits from another tab reach them. There is no global store and no event bus.

#### Domain types — `src/logic/types.ts`

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
export type ExerciseId = Brand<number, 'ExerciseId'>;
export type ProgramId = Brand<number, 'ProgramId'>;
export type DayId = Brand<number, 'DayId'>;
export type SessionId = Brand<number, 'SessionId'>;
export type EpochMs = number;

/** weightKg 0 = bodyweight, shown as "BW". reps ≥ 1. */
export type SetNumbers = { readonly weightKg: number; readonly reps: number };

export type Exercise = { id: ExerciseId; name: string; isBodyweight: boolean; archived: boolean };

export type DayRef = { id: DayId; name: string; position: number; archived: boolean };

export type PlannedExercise = {
  exerciseId: ExerciseId; name: string; isBodyweight: boolean;
  targetSets: number; targetReps: number; startWeightKg: number;
};

export type ExerciseRef = { exerciseId: ExerciseId; name: string; isBodyweight: boolean };

/** What src/db fetches. lastTime() decides which one counts. Each list is in setIndex order; [] means none. */
export type ExerciseHistory = {
  /** This exercise's sets in the most recent finished session of the shown day. */
  inLastSessionOfDay: readonly SetNumbers[];
  /** This exercise's sets in its most recent finished session on any day. */
  inLastSessionOfExercise: readonly SetNumbers[];
};

export type LoggedSet = { exerciseId: ExerciseId; setIndex: number; numbers: SetNumbers };
```

#### Today — `src/logic/today.ts`, `src/logic/lastTime.ts`, `src/logic/delta.ts`

```ts
export type TodayData =
  | { kind: 'noActiveProgram' }
  | { kind: 'noDays'; programId: ProgramId; programName: string }
  | ReadyToday;

/** The workout itself, from storage. The summary and the view are both built from it. */
export type TodayWorkout = {
  sessionId: SessionId | null;             // the open session, if any
  day: DayRef;                             // open session's day, else nextDay() of the active program
  plan: readonly PlannedExercise[];        // the shown day's exercises, by position
  offPlan: readonly ExerciseRef[];         // exercises with logged sets in the open session but not in plan
  history: ReadonlyMap<ExerciseId, ExerciseHistory>;  // covers plan ∪ offPlan
  logged: readonly LoggedSet[];            // the open session's checked sets
};

export type ReadyToday = {
  kind: 'ready';
  workout: TodayWorkout;
  programName: string;                     // the shown day's program
  dayNumber: number | null;                // 1-based among that program's visible days; null if the day is hidden
  dayCount: number;
  pickerDays: readonly DayRef[];           // visible days of the active program, by position
};

export type RowKey = `${number}:${number}`;          // `${exerciseId}:${setIndex}`
export type TodayDraft = {
  readonly minRows: ReadonlyMap<ExerciseId, number>;     // rows shown at least; "Add set" raises it by one
  readonly held: ReadonlyMap<RowKey, SetNumbers>;        // numbers a row keeps after it is unchecked
};
export const emptyDraft: TodayDraft;

export type Delta = { kind: 'kg'; amount: number } | { kind: 'reps'; amount: number };

export type TodayRow = {
  setIndex: number;
  numbers: SetNumbers;          // logged numbers if done; else held, else pre-fill
  done: boolean;
  baseline: SetNumbers;         // last time's numbers for this row; a row past them copies the row above
  delta: Delta | null;          // when numbers beat baseline, see delta()
};

export type TodayExercise = {
  exerciseId: ExerciseId; name: string; isBodyweight: boolean;
  inPlan: boolean;              // false for offPlan exercises, listed after the plan
  rows: readonly TodayRow[];
};

export type TodayView = {
  sessionId: SessionId | null;
  dayId: DayId; dayName: string; programName: string;
  dayNumber: number | null; dayCount: number;          // "Day 1 of 3 in Push Pull Legs"
  pickerDays: readonly { id: DayId; name: string; isShown: boolean }[];
  exercises: readonly TodayExercise[];
  progress: { done: number; total: number };
};

/** Row count per exercise = max(prefill length, highest logged setIndex + 1, highest held setIndex + 1,
 *  draft.minRows). Off-plan exercises show their logged sets only, compared against last time. */
export function buildTodayView(data: ReadyToday, draft: TodayDraft): TodayView;
export function addRow(draft: TodayDraft, exerciseId: ExerciseId, rowsNow: number): TodayDraft;
export function holdNumbers(draft: TodayDraft, exerciseId: ExerciseId, setIndex: number, n: SetNumbers): TodayDraft;

/** Literal concept rule: inLastSessionOfDay if non-empty, else inLastSessionOfExercise. */
export function lastTime(h: ExerciseHistory): readonly SetNumbers[];
/** max(targetSets, last.length) rows. Row i takes last[i]; rows past the end of last repeat its final
 *  row; when last is empty every row is startWeightKg × targetReps. An "Add set" row copies the
 *  numbers of the row above it, and that copy is also its baseline. */
export function prefillRows(p: PlannedExercise, last: readonly SetNumbers[]): readonly SetNumbers[];

/** Weight above baseline: { kind: 'kg', amount: the difference }, whatever the reps did.
 *  Same weight and more reps: { kind: 'reps', amount: the difference }. Otherwise null. */
export function delta(numbers: SetNumbers, baseline: SetNumbers): Delta | null;
export function formatWeight(kg: number): string;   // 0 → "BW", 22.5 → "22.5", 60 → "60"
export function formatDelta(d: Delta): string;      // "+2.5 kg", "+1 rep", "+2 reps"
```

#### Next day and summary — `src/logic/nextDay.ts`, `src/logic/summary.ts`

```ts
/**
 * days: every day of the active program, hidden ones included, in any order.
 * lastFinishedDayId: the day of the most recent finished session whose day belongs to the active
 * program (sessions of other programs are ignored), or null when there is none.
 * Returns the first visible day after lastFinishedDayId by position, wrapping around.
 * Returns the first visible day when lastFinishedDayId is null or not in `days`.
 * Returns null when there is no visible day.
 */
export function nextDay(days: readonly DayRef[], lastFinishedDayId: DayId | null): DayId | null;

export type WorkoutSummary = {
  dayName: string;
  setsDone: number;
  totalKg: number;                    // Σ weightKg × reps over checked sets; bodyweight sets add 0
  improvements: readonly { exerciseId: ExerciseId; name: string; best: SetNumbers; delta: Delta }[];
                                      // best improved set per exercise: highest weight, then reps
  nextDay: { id: DayId; name: string } | null;
};
/** Works from the stored workout only; it never sees the header, the picker, the view or the draft. */
export function summarize(workout: TodayWorkout, next: { id: DayId; name: string } | null): WorkoutSummary;
```

#### Progress — `src/logic/progress.ts`

```ts
export type ProgressSession = {
  sessionId: SessionId; finishedAt: EpochMs;
  programName: string; dayName: string;
  sets: readonly SetNumbers[];        // this exercise's checked sets, by setIndex
};
export type ProgressMetric = 'topWeightKg' | 'mostReps';
export type ProgressPoint = { sessionId: SessionId; at: EpochMs; value: number };

/** topWeightKg = the heaviest checked set per session; mostReps when isBodyweight. Points oldest first. */
export function progressSeries(sessions: readonly ProgressSession[], isBodyweight: boolean):
  { metric: ProgressMetric; points: readonly ProgressPoint[] };
```

#### Program drafts — `src/logic/programDraft.ts`

```ts
export type DayExerciseDraft = {
  exerciseId: ExerciseId;
  targetSets: number;                // ≥ 1
  targetReps: number;                // ≥ 1
  startWeightKg: number;             // ≥ 0; the editor defaults to 20, or 0 when isBodyweight
};
export type DayDraft = { id: DayId | null; name: string; exercises: readonly DayExerciseDraft[] };
/** Order in the arrays is the order. Hidden days are not in a draft. */
export type ProgramDraft = { id: ProgramId | null; name: string; days: readonly DayDraft[] };

export function addExerciseToDay(d: ProgramDraft, dayIndex: number, e: DayExerciseDraft): ProgramDraft;
// …and similar draft edits (rename, move, remove). They are pure, and their shape is the implementer's.

/**
 * The single home of "nothing logged is ever erased". A day missing from the draft is hidden
 * if it is in daysWithHistory, else deleted. A link missing from the draft is always deleted
 * (unlinking). Links are matched by exerciseId within a day. ProgramSavePlan is shared only between src/logic and src/db; its shape is the
 * implementer's. Invariant: no id in daysWithHistory is ever in its deletions.
 */
export function planProgramSave(current: ProgramDraft | null, draft: ProgramDraft,
                                daysWithHistory: ReadonlySet<DayId>): ProgramSavePlan;
```

#### Storage — `src/db/`

```ts
// database.ts
/** The handle every storage function takes. Opaque outside src/db: callers can pass it, not use it.
 *  A private helper in src/db unwraps it to expo-sqlite's SQLiteDatabase. */
export type Db = Brand<object, 'Db'>;
/** Wraps expo-sqlite's SQLiteProvider. Opens the database, turns on foreign keys, then runs
 *  migrations by user_version (2 = seed). The file name and the migrations are private to src/db. */
export function DatabaseProvider(props: { children: React.ReactNode }): JSX.Element;
export function useDb(): Db;

// workout.ts
export function loadToday(db: Db): Promise<TodayData>;
/** Opens a session for dayId if none is open. Upserts on (session, exercise, setIndex).
 *  Throws InvariantError if the open session belongs to another day. */
export function logSet(db: Db,
  input: { dayId: DayId; set: LoggedSet }): Promise<SessionId>;
/** Deletes the row from the open session. Does nothing if there is no such row. The session stays open, even if empty. */
export function unlogSet(db: Db, input: { exerciseId: ExerciseId; setIndex: number }): Promise<void>;
/** No open session: opens an empty one for dayId, so the choice survives a reload.
 *  Open session: moves it to dayId; its logged sets come along and show as offPlan if needed. */
export function switchDay(db: Db, dayId: DayId): Promise<void>;
/** One transaction. Loads only a TodayWorkout. With logged sets: summarise, refresh the name copies, set finishedAt.
 *  Without (or with no open session): delete the session, so the next day does not move. */
export function finishWorkout(db: Db): Promise<
  { kind: 'finished'; summary: WorkoutSummary } | { kind: 'discarded' }>;

// programs.ts
export type ProgramListItem = { id: ProgramId; name: string; isActive: boolean; dayNames: readonly string[] };
export function listPrograms(db: Db): Promise<readonly ProgramListItem[]>;   // visible only
export function loadProgramEditor(db: Db, programId: ProgramId | null):
  Promise<{ draft: ProgramDraft; exercises: readonly Exercise[] }>;   // exercises: hidden ones included, for names
/** One transaction. Validates the draft (names non-empty after trim, targets ≥ 1, weight ≥ 0,
 *  no repeated exerciseId in a day) and throws InvariantError if it fails. A new program
 *  becomes active only when no program is active. */
export function saveProgram(db: Db, draft: ProgramDraft):
  Promise<{ programId: ProgramId; hiddenDayNames: readonly string[] }>;
export function setActiveProgram(db: Db, programId: ProgramId): Promise<void>;
/** Hidden if any of its days has history, else deleted. Either way it stops being active. */
export function deleteProgram(db: Db, programId: ProgramId): Promise<'deleted' | 'hidden'>;

// exercises.ts
export function listExercises(db: Db, opts?: { includeHidden?: boolean }): Promise<readonly Exercise[]>;
/** Returns the existing exercise on a case-insensitive name match, un-hiding it; else creates one. */
export function createExercise(db: Db, input: { name: string; isBodyweight: boolean }): Promise<Exercise>;
/** A rename applies everywhere. Throws NameTakenError on a clash. */
export function updateExercise(db: Db, id: ExerciseId,
  patch: { name?: string; isBodyweight?: boolean }): Promise<Exercise>;
/** Hidden if it has any SetLog, else deleted (its day links go with it). */
export function deleteExercise(db: Db, id: ExerciseId): Promise<'deleted' | 'hidden'>;

// progress.ts
export type ProgressListItem = {
  exerciseId: ExerciseId; name: string; isBodyweight: boolean; archived: boolean;
  lastDoneAt: EpochMs; sessionCount: number;
};
/** Every exercise with a set in a finished session, hidden ones included. Newest lastDoneAt first. */
export function listProgress(db: Db): Promise<readonly ProgressListItem[]>;
export function getExerciseProgress(db: Db, id: ExerciseId): Promise<{
  exercise: Exercise; metric: ProgressMetric;
  points: readonly ProgressPoint[];              // oldest first
  sessions: readonly ProgressSession[];          // newest first
}>;

// errors.ts
export class NameTakenError extends Error { readonly name: 'NameTakenError'; readonly takenBy: ExerciseId }
export class InvariantError extends Error { readonly name: 'InvariantError' }   // a caller broke a contract
```

`Db` is opaque to callers; `src/db` unwraps it and uses expo-sqlite's methods directly (decision "Data layer and test approach"). A screen cannot run SQL with it.

## Synthesis decision

One candidate, so there was nothing to compare or graft. Three models were asked (opus, astra, neon);
astra and neon dropped out because their command-line tools (`codex`, `agy`) are not installed on this
Mac. The opus candidate is the base. Three rounds of design checks then changed five things in it: the summary is built from stored workout data, not from the screen's view; the database handle is opaque outside `src/db`; the link between a day and an exercise has no id of its own; the workout data is its own type (`TodayWorkout`); and `logSet` takes a `LoggedSet`. It was screened against the design red flags by
hand: every stored or in-memory part names its creator, readers and remover (the table under "Who
owns each moving part"); no state has two writers; the delete-or-hide rule has one home
(`planProgramSave`). Two facts the candidate left open were then read from the expo-sqlite 58.0.18
package and moved out of Open questions (see below).

## Trade-offs accepted

- **We accept losing the unsaved draft if the app is killed, in exchange for one store of workout state.** The draft holds rows added with "Add set" and the numbers a row keeps after an uncheck. Checked sets are always safe. This is deliberate, not an oversight: decision "Data model changes" keeps unchecked rows out of the database.
- **We accept rereading the whole `loadToday` data after every tap (about ten tiny queries), in exchange for no cache and no sync code.** The hook may update the screen optimistically before the reread returns. It must never keep a second copy of logged sets.
- **We accept that program edits save only when the editor closes, in exchange for one `saveProgram` call.** That call holds the delete-or-hide rule in one tested pure function, `planProgramSave`. A killed app mid-edit loses those edits.
- **We accept that `switchDay` with checked sets files them under the new day's session, in exchange for zero data loss and no dialog.** The user chose this on 2026-11-28. The same offPlan rule already has to exist for mid-workout program edits.
- **We accept deriving the next day on every load, in exchange for removing a stored pointer that could drift from the sessions.** The prototype stored it (read: prototype line 245); this design does not.
- **We accept three small departures from the request and decision "Data model changes": `order` is named `position`, `startWeightKg` is NOT NULL, and DayExercise has no id of its own (its key is the day plus the exercise).** Made for safer SQL, fewer null branches, and no storage key travelling through the editor.
- **We accept that SQL is not unit-tested; only the rules are (decision "Data layer and test approach").** Query bugs show up in the milestone runs in the browser.

## Alternatives considered

- **An in-memory workout store (React context or a state library) as the live source, flushed to SQLite on each check.** It lost because it creates two sources of truth that must be reconciled on resume after a kill. It would also widen the Today surface with store actions plus persistence.
- **Persisting every row, checked or not (a planned-rows table).** It lost because it breaks decision "Data model changes", turns "Finish keeps only checked sets" into a cleanup step, and adds a table whose only job is screen layout.
- **Fine-grained program commands that write at once (`addDay`, `moveDay`, `renameDay`, `removeDayExercise` and about eight more).** It lost because it gives callers twelve functions instead of three. It also spreads the "has history means hide" rule across several commands instead of one tested diff.
- **A settings row with `activeProgramId` and `nextDayId`.** It lost because `isActive` with a partial unique index already enforces "one active". The next day is derived, so storing it only adds drift.
- **Composing the Today view inside `src/db` (screens get a finished `TodayView`).** It lost because the draft would then have to cross into the storage module or be persisted. Joining at the read boundary keeps each piece of state in one home.

## Cross-cutting notes

- **Consistency:** `finishWorkout`, `saveProgram`, `deleteProgram` and the migrations each run in one `withTransactionAsync`. `withExclusiveTransactionAsync` is not supported on web (read: ground.md).
- **Consistency:** the three key rules live in the schema itself: one active program, one open session, and one exercise per name. They are enforced by unique indexes (ran: sqlite3 3.51 in scratch), not by app code.
- **Performance:** a year of use is about 4,000 SetLog rows (inferred: 4 sessions × 5 exercises × 4 sets × 52 weeks). The indexes above cover every query. No cache is needed.

## Open questions and risks

Settled since the sketch:

- `SQLiteProvider` with `databaseName` and `onInit`, `useSQLiteContext`, and `withTransactionAsync`
  exist in expo-sqlite 58.0.18 (read: the package's `build/hooks.d.ts` and `build/SQLiteDatabase.d.ts`).
- The headers go in `metro.config.js` through `server.enhanceMiddleware`; the SDK 58 docs page gives
  exactly that snippet (read by a subagent, see ground.md).
- "Last time" when the day's most recent session skipped the exercise: the exercise's latest sets from
  any day, the concept read literally. (our call)
- A new program becomes active only when no program is active; otherwise the user switches to it in
  the program list. (our call)
- Exercise rename, the bodyweight switch and hide/delete live in the exercise picker that the program
  editor opens to add an exercise: each row there has an edit control. (our call)

- Project setup: the default `create-expo-app` template on SDK 58, npm, TypeScript strict. (our call)
- Reordering days and exercises in the editor uses up and down buttons; no drag library. (our call)
- The editor never fails to save on leave: an empty program or day name is saved as a default
  ("Program", "Day 1"); a new program left with no name and no days is not saved. (our call)
- Each added library and why it is there is listed in `README.md` under "Dependencies". (our call)
- Tests: `lastTime`, `prefillRows` and `nextDay` are required by the concept; `delta`, `summarize`
  and `planProgramSave` are tested too, since they are pure and cheap. (our call)
- Picking a different day after checking sets moves those sets along with the workout. Nothing is
  thrown away and no dialog is shown (user, 2026-11-28). The prototype's silent discard is not copied.

Answered during the build:

- Answered in milestone (a), seen in Chromium: browser data survives a page reload (the database is
  kept in the site's private file storage). A second tab cannot open the database while the first is
  open and shows a blank screen; the first tab keeps working. Both are noted in `README.md`.
