# CONCEPT: Personal gym tracker (Android, v1)

A workout logging app I am building for myself. I used to track progress in Google Sheets but stopped
because it was too much effort: logging was slow, and changing or switching programs (PPL,
upper/lower, bro split) was a headache. This app exists to make tracking so easy I actually keep doing
it. The core rule is that the app remembers for me, and every design decision should protect that.

## Who and when

Single user (me), on an Android phone, mid-workout between sets.

## What it has to make possible

I open the app mid-workout and it already knows which day of my split is next, with every exercise
pre-filled with the weight and reps from the last time I did that day. If I hit the same numbers,
logging a set is one tap; changing a number is a quick +/- stepper, without a keyboard.

## What it does

v1 has only these three screens.

### Today

A big day name at the top (e.g. "Push"); tapping it picks a different day. A progress bar shows sets
done out of total. Each exercise lists its sets as rows: set number, weight × reps pre-filled from the
last session, and a round check button.

Tapping the check marks the set done at those numbers. Tapping the numbers opens a bottom sheet with
steppers (weight ±2.5 kg, reps ±1) and a "Save set" button that also marks the set done. When I beat
last time, the set shows a small "+2.5 kg" or "+1 rep" tag. A haptic tick fires when a set is marked
done.

There is an "Add set" under each exercise and a sticky "Finish workout" button. Finish shows a
summary: sets done, total kg moved, what improved vs last time, and a button to start the next day in
the split.

A check saves the set at once, and tapping a done check again undoes it. Opening the app with an
unfinished workout resumes it. Finish keeps only the checked sets; finishing with nothing checked
throws the workout away and does not move the next day. Next time, an exercise shows as many rows as
its target sets or the sets checked last time, whichever is more.

Picking a different day after checking sets keeps those sets: they move with the workout to the
picked day. Nothing is thrown away and the app does not ask.

### Programs

Create, edit, and switch between programs (e.g. Push Pull Legs, Upper/Lower). A program has ordered
days; a day has ordered exercises with target sets and reps. Exercises are shared entities: "Bench
press" on Push day and on Upper day share one history.

An exercise in a day carries a starting weight, set with the same +/- stepper when the exercise is
added (20 kg unless changed, 0 for bodyweight); it pre-fills the first session, and after that last
time takes over.

Nothing logged is ever erased. Removing an exercise from a day only unlinks it. Deleting a day or a
program that has history hides it, and its sessions stay in Progress. Renaming an exercise renames it
everywhere. An exercise with history cannot be deleted, only hidden from pickers.

### Progress

A list of exercises; tapping one shows a simple line chart of top-set weight (the heaviest checked
set of each session) over time, plus a list of past sessions. A bodyweight exercise charts the most
reps in a set instead. There is no estimated 1RM in v1.

### Last time and next day

"Last time" for pre-filling is the most recent finished session of the same day, falling back to the
exercise's most recent sets from any day. The next day is the one after the last finished day in the
active program.

## What it does not do

Out of scope for v1, and not to be added:

- Accounts
- Cloud sync
- Social features
- Exercise images or videos
- Rest timer
- Plate calculator
- Nutrition
- Notifications

## Constraints

All from the request.

- Expo (React Native) + TypeScript, strict mode.
- expo-sqlite for local storage. Offline-first, no backend, no accounts.
- Light and dark mode following the system setting.
- Units: kg.
- Design is minimalist and calm: very few buttons, no images, no clutter. One condensed bold typeface
  for numbers and the day name (e.g. Barlow Condensed), a clean sans for everything else. Cool grey
  background, white surfaces, one blue accent used only for "done" and "improved". Big numbers, touch
  targets of at least 48px, readable at arm's length.
- The Today screen matches the flow and feel of the prototype in `docs/prototype-today.html`.
- Data model: the request's six tables, with these additions decided in charting: DayExercise has a
  starting weight; Exercise, Program and ProgramDay can be hidden instead of deleted;
  Session keeps a copy of the program and day names; a SetLog row exists only for a checked set, and
  weight 0 means bodyweight, shown as "BW". The request's starting point: Exercise (id, name, isBodyweight); Program (id,
  name, isActive); ProgramDay (id, programId, name, order); DayExercise (dayId, exerciseId, order,
  targetSets, targetReps); Session (id, dayId, startedAt, finishedAt); SetLog (id, sessionId,
  exerciseId, setIndex, weightKg, reps, completedAt).
- Work starts with a short plan proposing the folder structure, data layer, and navigation, and asks
  anything unclear before code is written.
- Built in milestones I can run after each one: (a) data layer + seed a sample PPL program, (b) Today
  screen with logging and finish summary, (c) Programs editor, (d) Progress charts. I have no phone to
  test on and no room for an emulator, so each milestone runs in the browser (Expo's web mode), for
  testing only. The code stays Android-ready; installing it on a phone comes later, outside this run.
  The haptic tick cannot be felt in the browser.
- Unit tests for the "last time" pre-fill and next-day logic.
- Dependencies stay minimal; any library added is explained, with why.

## References

- `docs/prototype-today.html` (prototype of the Today screen)
- `docs/2026-11-27-gym-tracker/0-REQUEST.md`

## History

- 2026-11-27: drafted from 0-REQUEST.md.
- 2026-11-27: Open changed during charting (the author supplied the prototype; it is now in `docs/`).
- 2026-11-28: Today, Programs, Progress and Constraints changed during charting (Workout in progress; First weight for an exercise with no history; Editing programs that already have history; Progress chart metric; Data model changes).
- 2026-11-28: Constraints changed during charting (How the app gets on the phone).
- 2026-11-28: Today changed during architecture sign-off (picking a different day keeps checked sets).
- 2026-11-28: Constraints changed at architecture sign-off (DayExercise keeps no id of its own; see 2-ARCHITECTURE.md, Trade-offs).
