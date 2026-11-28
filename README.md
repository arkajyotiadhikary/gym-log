# Gym Log

A personal workout logger for Android, built with Expo (React Native) and TypeScript. It works
offline and keeps everything in a local SQLite database. There are no accounts and no network calls.

The design documents are in `docs/2026-11-27-gym-tracker/`.

## Run it

```bash
npm install
npm run web        # opens the app in the browser at http://localhost:8081
```

The browser version exists for testing only. The code stays Android-ready (`npm run android` needs
a phone or an emulator), and installing on a phone is not set up yet.

## Checks

```bash
npm test             # unit tests (Jest)
npm run typecheck    # TypeScript, strict mode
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
| `react-dom`, `react-native-web` | Run the app in the browser, which is the only test device for now. |
| `expo-sqlite` | Local storage. The app is offline and has no backend. |
| `expo-font`, `@expo-google-fonts/barlow`, `@expo-google-fonts/barlow-condensed` | The two typefaces, bundled into the app so they work offline. |
| `expo-haptics` | The short tick when a set is marked done. |
| `react-native-svg` | Draws the progress line chart by hand, instead of adding a chart library. |
| `expo-status-bar`, `expo-system-ui` | Status bar and root background follow light and dark mode on Android. |
| `jest`, `jest-expo`, `@types/jest` (dev) | Unit tests for the rules. |
| `typescript`, `@types/react` (dev) | Strict type checking. |

Left out on purpose: a bottom-sheet library (React Native's `Modal` is enough), a chart library, an
ORM, a state-management library, an icon set, and animation or gesture libraries.
