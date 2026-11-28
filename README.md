# Gym Log

A workout logger for Android that remembers your numbers, so you do not have to.

Most gym apps make you type every set. Gym Log opens on the next day of your program with every
set already filled in from last time. If you lifted the same as last week, logging a set is one
tap. If you lifted more, two taps on a plus button change the number. There is no keyboard in the
middle of a workout.

It works fully offline. Your data stays on your phone in a local database. There are no accounts,
no ads and no network calls.

<p>
  <img src="docs/screenshots/today.png" width="240" alt="Today screen with sets filled in from last time">
  <img src="docs/screenshots/set-editor.png" width="240" alt="Changing the weight of a set with plus and minus buttons">
  <img src="docs/screenshots/summary.png" width="240" alt="Summary shown after finishing a workout">
</p>

## What it does

**Today** is the screen you use in the gym.

- It opens on the next day of your active program. After Push comes Pull, then Legs, then Push again.
- Every set shows the weight and reps you did last time on that day.
- Tap the circle to mark a set done. The phone gives a short tick.
- Tap the numbers to change them with plus and minus buttons. Weight moves in 2.5 kg steps.
- A small tag such as "+2.5 kg" shows where you beat last time.
- "Add set" adds one more set to an exercise.
- You can switch to another day from the day name at the top.
- "Finish workout" shows a summary: sets done, total kilos moved, and where you beat last time.
- Close the app in the middle of a workout and it picks up where you left off.
- A day with no exercises works as a rest day. "Next day" moves you on.

**Programs** is where you set up what you train.

- The app comes with nine ready-made programs (listed below). One tap makes any of them active.
- You can edit any program or build your own: add, rename, reorder and remove days and exercises.
- Each exercise in a day has a target: sets, reps and a starting weight.
- Exercises can be marked as bodyweight, for moves such as pull-ups.
- Deleting a program never deletes the workouts you already logged.

**Progress** shows how each exercise is going.

- A list of every exercise you have logged, with the number of sessions.
- A line chart of your heaviest set per session. For bodyweight exercises it charts reps.
- Every past session of that exercise, set by set.

<p>
  <img src="docs/screenshots/programs.png" width="240" alt="Programs list with ready-made programs">
  <img src="docs/screenshots/program-editor.png" width="240" alt="Editing the days and exercises of a program">
  <img src="docs/screenshots/exercise-progress.png" width="240" alt="Progress chart and past sessions for one exercise">
</p>

The screenshots come from the browser build at phone size, in dark mode. The app follows the
phone's light or dark setting.

## Ready-made programs

| Program | Days |
|---|---|
| Push Pull Legs (active on first start) | Push, Pull, Legs |
| StrongLifts 5×5 | Workout A, Workout B |
| Starting Strength | Workout A, Workout B |
| Ice Cream Fitness 5×5 | Workout A, Workout B |
| Full Body 3 Day | Day A, Day B, Day C |
| Upper Lower | Upper A, Lower A, Upper B, Lower B |
| PHUL | Upper Power, Lower Power, Upper Hypertrophy, Lower Hypertrophy |
| Arnold Split | Chest & Back, Shoulders & Arms, Legs |
| 5 Day Body Part Split | Chest, Back, Shoulders, Legs, Arms |

The starting weights are light defaults. Change them to your own in the program editor, or just
log your real numbers once; the app uses them from then on.

Programs that change sets and reps from week to week, such as 5/3/1, GZCLP and nSuns, are not
included. The app stores one fixed target per exercise, so it cannot describe them yet.

## What it does not do

No accounts, cloud sync or backup. No rest timer. No exercise pictures or videos. No pounds, only
kilograms. No iPhone build has been tried.

## Status

Version 1. It runs on a real Android phone, from an installable app file (APK) or through Expo
Go. There is no store listing yet. The rules for pre-filling sets and picking the next day have unit
tests. The database code has no automated tests yet.

## Install on Android

You only need an Android phone.

1. On the phone, open the [releases page](https://github.com/arkajyotiadhikary/gym-log/releases/latest)
   and download the `.apk` file.
2. Open the downloaded file. Android asks once to allow installs from your browser. Allow it.
3. Tap Install, then open Gym Log.

To update, install a newer APK over the old one. Your logged workouts stay.

## How the APK is built

`.github/workflows/build-apk.yml` runs on GitHub every time a pull request is merged into
`gym-tracker-v1`. It runs the checks, builds a signed APK and attaches it to a new release.
Changes that only touch documents do not start a build. The workflow can also be started by hand
from the Actions tab.

`.github/workflows/checks.yml` runs the type check, lint and tests on every pull request.

- The build number is the workflow run number, so each release installs over the one before.
- The APK holds the two ARM builds that real phones use. It does not run on x86 emulators.
- Every release is signed with the same key. The key and its password live in two repository
  secrets, `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`. Keep a backup of the key
  file. If the key is lost, new builds cannot update the installed app, and users must uninstall
  it and lose their data.

## Run it

You need Node.js.

```bash
npm install
npm run web        # opens the app in the browser at http://localhost:8081
```

On an Android phone:

1. Install Expo Go from the Play Store.
2. Run `npm start` and scan the QR code with Expo Go. The phone and the computer must be on the
   same Wi-Fi.
3. Over USB instead: turn on USB debugging, run `adb reverse tcp:8081 tcp:8081`, then open
   `exp://127.0.0.1:8081` in Expo Go.

The design documents are in `docs/2026-11-27-gym-tracker/`.

## Checks

```bash
npm test             # unit tests (Jest)
npm run typecheck    # TypeScript, strict mode
npm run lint         # ESLint with Expo's rules, no warnings allowed
npx expo export --platform web   # proves the web build bundles
```

## Notes for the browser

- The database in the browser needs two response headers on the page
  (`Cross-Origin-Embedder-Policy` and `Cross-Origin-Opener-Policy`). `metro.config.js` adds them on the
  dev server. They only reach the page itself when `web.output` in `app.json` is `static`, so keep
  that setting. A blank screen on web usually means these headers are missing.
- Data survives a page reload: the browser keeps the database in the site's private file storage
  (seen in Chromium: reloading does not seed a second program). Clearing site data, or serving the
  app from another port, starts again from the seeded sample program.
- Use one tab. A second tab on the same browser profile cannot open the database while the first
  is open, and shows a blank screen (seen in Chromium: "Access Handles cannot be created if there
  is another open Access Handle"). The first tab keeps working. Close the extra tab and reload.
- Browsers have no haptics, so the tick on a finished set cannot be felt there.

## Folders

- `app/`: routes only (three tabs: Today, Programs, Progress).
- `src/ui/`: theme, shared components and each tab's components and hooks.
- `src/db/`: the database: schema, migrations and every query.
- `src/logic/`: types and pure rules, with their tests.

## Dependencies

Each library beyond the Expo starter, and why it is here.

| Library | Why |
|---|---|
| `expo-router` | File-based navigation: the three bottom tabs and the screens inside them. |
| `react-native-safe-area-context`, `react-native-screens`, `expo-linking`, `expo-constants` | Required by `expo-router`. |
| `react-dom`, `react-native-web` | Run the app in the browser, for quick testing without a phone. |
| `expo-sqlite` | Local storage. The app is offline and has no backend. |
| `expo-font`, `@expo-google-fonts/barlow`, `@expo-google-fonts/barlow-condensed` | The two typefaces, bundled into the app so they work offline. |
| `expo-haptics` | The short tick when a set is marked done. |
| `react-native-svg` | Draws the progress line chart by hand, instead of adding a chart library. |
| `expo-status-bar`, `expo-system-ui` | Status bar and root background follow light and dark mode on Android. |
| `jest`, `jest-expo`, `@types/jest` (dev) | Unit tests for the rules. |
| `typescript`, `@types/react` (dev) | Strict type checking. |

Left out on purpose: a bottom-sheet library (React Native's `Modal` is enough), a chart library, an
ORM, a state-management library, an icon set, and animation or gesture libraries.
