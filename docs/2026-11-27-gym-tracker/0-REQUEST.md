ok this is what I want 
# Project: Personal gym tracker (Android, v1)

## Context
I'm building a workout logging app for myself. I used to track progress in
Google Sheets but stopped because it was too much effort. Logging was slow,
and changing or switching programs (PPL, upper/lower, bro split) was a
headache. This app exists to make tracking so easy I actually keep doing it.

Single user (me), Android phone, used mid-workout between sets.

## The core rule
The app remembers for me. When I open it, it already knows which day of my
split is next and shows every exercise pre-filled with the weight and reps
from the last time I did that day. If I hit the same numbers, logging a set
is ONE tap. Changing a number is a quick +/- stepper, not a keyboard.
Every design decision should protect this.

## v1 screens (only these three)
1. **Today**
   - Big day name at the top (e.g. "Push"); tap it to pick a different day.
   - Progress bar: sets done out of total.
   - Each exercise lists its sets as rows: set number, weight × reps
     (pre-filled from last session), and a round check button.
   - Tap check = set done at those numbers. Tap the numbers = bottom sheet
     with steppers (weight ±2.5 kg, reps ±1) and a "Save set" button that
     also marks it done.
   - If I beat last time, show a small "+2.5 kg" or "+1 rep" tag on that set.
   - "Add set" under each exercise. Sticky "Finish workout" button.
   - Finish shows a summary: sets done, total kg moved, what improved
     vs last time, and a button to start the next day in the split.
2. **Programs**
   - Create, edit, and switch between programs (e.g. Push Pull Legs,
     Upper/Lower).
   - A program has ordered days; a day has ordered exercises with target
     sets and reps.
   - Exercises are shared entities: "Bench press" on Push day and on Upper
     day share one history.
3. **Progress**
   - List of exercises; tap one to see a simple line chart of top-set
     weight (or estimated 1RM) over time, plus a list of past sessions.

## Data model (starting point; improve it if needed)
- Exercise (id, name, isBodyweight)
- Program (id, name, isActive)
- ProgramDay (id, programId, name, order)
- DayExercise (dayId, exerciseId, order, targetSets, targetReps)
- Session (id, dayId, startedAt, finishedAt)
- SetLog (id, sessionId, exerciseId, setIndex, weightKg, reps, completedAt)

"Last time" for pre-filling = the most recent finished session of the same
day, falling back to the exercise's most recent sets from any day.
The next day = the one after the last finished day in the active program.

## Tech
- Expo (React Native) + TypeScript, strict mode
- expo-sqlite for local storage. Offline-first, no backend, no accounts
- Light and dark mode following the system setting
- Units: kg

## Design direction
Minimalist and calm. Very few buttons, no images, no clutter.
- One condensed bold typeface for numbers and the day name (e.g. Barlow
  Condensed), a clean sans for everything else
- Cool grey background, white surfaces, one blue accent used only for
  "done" and "improved"
- Big numbers, touch targets of at least 48px, readable at arm's length
- Haptic tick when a set is marked done
- A prototype of the Today screen is in `docs/prototype-today.html`. Match
  its flow and feel.

## Out of scope for v1
Accounts, cloud sync, social features, exercise images/videos, rest timer,
plate calculator, nutrition, notifications. Don't add them.

## How I want you to work
1. Read this and the prototype, then propose the folder structure, data
   layer, and navigation in a short plan. Ask me anything unclear before
   writing code.
2. Build in milestones I can run on my phone after each one:
   (a) data layer + seed a sample PPL program,
   (b) Today screen with logging and finish summary,
   (c) Programs editor,
   (d) Progress charts.
3. Write unit tests for the "last time" pre-fill and next-day logic.
4. Keep dependencies minimal. Explain any library you add and why.

## References

- `docs/prototype-today.html` (prototype of the Today screen, named in the request)
