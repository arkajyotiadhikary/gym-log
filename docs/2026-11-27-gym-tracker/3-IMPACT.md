# IMPACT: Personal gym tracker (Android, v1)

Expected footprint of the change. The repository holds no application code today, so every row is
new. Rows are things a person would name, not files.

| Area | Kind | Change | The one fact it is safe because of | Confidence |
|---|---|---|---|---|
| Expo project (config, scripts, TypeScript strict) | infra | new | Nothing exists to break; the default SDK 58 template is the starting point. | ran (`ls`: no app code) |
| Web test setup (`metro.config.js`: wasm asset, two response headers) | infra | new | It only affects the browser dev server; the Android build ignores it. | pointed (SDK 58 docs page) |
| Local database (six tables, migrations, seeded Push Pull Legs) | store | new | The database is created on first open; there is no earlier data to migrate. | ran (no database exists) |
| Rules (last time, pre-fill, next day, beat-last-time tag, summary, progress series, program save plan) | service | new | Pure functions with unit tests; they touch no storage and no screen. | said |
| Today screen (logging, day picker, set editor, finish summary) | screen | new | It reads and writes only through the storage functions; the only unsaved state is "Add set" rows and held numbers. | said |
| Programs screens (list, editor, exercise picker) | screen | new | One save per edit, and anything with history is hidden, never deleted. | said |
| Progress screens (exercise list, chart and past sessions) | screen | new | Read-only; they never write. | said |
| Haptic tick | integration | new | One helper owns it; it does nothing in the browser. | said |
| Bundled fonts (Barlow, Barlow Condensed) | infra | new | Shipped inside the app, so they work offline. | said |
| README (how to run, dependencies and why) | infra | new | Documentation only. | said |

Confidence: **said** the user asserted it; **pointed** a line or doc was cited; **showed** the code was
read and quoted; **ran** a test or command confirmed it; **reproduced** the behaviour was seen in the
running app.

## Must not change

- `docs/prototype-today.html`: it is the reference for the Today screen, not a file the build edits.
- `docs/2026-11-27-gym-tracker/0-REQUEST.md`: the request as written.
- `.beads/`, `AGENTS.md`, `CLAUDE.md`: tracker setup written by `bd init`; app work has no reason to touch them.
- Nothing from the concept's "What it does not do" appears: no accounts, sync, network calls, rest
  timer, plate calculator, notifications, images. A network request or a backend URL anywhere in the
  app would be a surprise.
- No web-only code paths in screens or rules. Platform differences live in `metro.config.js`, the
  root layout and the haptics helper only.

## Data and rollout

None. A new local database with a seed that runs once; rollback = revert. There are no users and no
earlier data.

## Look where grep stops

- The browser stores the database in the origin's private file storage (inferred from the package's
  web worker, not run). Clearing site data or changing the dev server's port gives an empty, re-seeded
  app; that is expected, not a bug.
- The two response headers must be present or the database fails to open in the browser. A blank
  screen on web points here first.
- Schema changes after milestone (a) need a new numbered migration; editing an old one does nothing on
  a browser that already ran it.
