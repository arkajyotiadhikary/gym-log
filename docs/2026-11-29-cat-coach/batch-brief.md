# Cat coach: brief for an animation batch

You are animating a batch of gym exercises for the cat coach (GitHub issue #16 in
arkajyotiadhikary/gym-log). The app shows an original kawaii, Japanese "flyer"-style muscular
cat that performs each exercise in a loop. Main muscles glow in a red halftone, helper muscles in
light pink. Everything is code-driven SVG (react-native-svg); there are no image files.

## What already exists (read these first, in this order)

1. `src/logic/cat/rig.ts` — the puppet rig. Poses are plain numbers; a `Move` is
   `{ period, gear, view?, props?, effort, still, keys }`. Keys are `[t, pose, ease]` with t in 0..1
   and eases `io | in | out | back`. The first and last key must be the same pose so the loop is
   seamless. Two bases:
   - `base: 'feet'` — near ankle planted at ANCHOR; `shin`/`thigh` are "up" angles. Far leg is
     IK-planted by default. Use for standing moves.
   - `base: 'hip'` — hip placed at ANCHOR + (hipX, hipY); legs are `fk` (thigh/shin angles) or
     `ik` (ankle target ax/ay). Far leg defaults to `same`. Use for lying, seated, hanging,
     kneeling moves.
   Arms: `mode 'fk'` (ua/fa angles) or `'ik'` (paw target tx/ty with `bend` side), `frame`
   `torso | shoulder | world`, `len`/`lenUpper` foreshorten. The far arm can be `copy`, `fk` or
   `ik`. `torso` tilts the whole upper body, so a lying cat is just a big torso angle.
   `gear: 'barbell' | 'dumbbell' | 'none'` draws the gear at the paws. `view: -1` flips the bar slant.
   `effort: [start, end]` is the hard part of the rep (face squints, sweat, burst brightens).
   `still` is the loop time used for the frozen picture (reduce motion and list previews) — pick
   the most readable moment.
2. `src/logic/cat/frame.ts` — turns a move + time into transforms for the drawing.
3. `src/logic/cat/moves/core.ts` — six finished moves (Squat, Overhead press, Deadlift, Dumbbell
   shoulder press, Bicep curl, Barbell curl) and `neutralMove`. Copy their style and timing.
4. `src/ui/cat/CatCoach.tsx` — the drawing. It exports `Bar`, `PlateArt`, `DumbbellBack`,
   `DumbbellFront` for reuse. Props are drawn in three layers (`back`, `mid`, `front`).
5. `src/ui/cat/props/types.ts` — a prop is `(props: { spec, frame, layer, colors }) => element | null`.
   `spec` comes from `move.props` (any numbers/strings you like), `frame` gives every joint
   (`frame.skeleton` has hip, knee, ankle, shoulder, elbow, paw, farPaw, …) so a cable handle can
   follow the paw. Return null for layers you do not draw on. Coordinates are stage units.
6. `src/ui/cat/colors.ts` — use these colours only (ink, fur, steel, plate, pad, frame, yellow,
   red, …) so light and dark mode both work.
7. `docs/2026-11-29-cat-coach/cat-prototype.html` — the reference art the rig was ported from.
8. `src/logic/exerciseInfo.ts` — muscles and katakana for each exercise (already filled in; do not edit).

Stage: viewBox `0 -24 400 444`, floor at y=377. Keep the whole cat and its gear inside it. The
list preview crops to `{x:60, y:60, w:280, h:320}`, so the cat at its `still` time should read
well inside that box too.

## Your files — edit ONLY these two

- `src/logic/cat/moves/<batch>.ts` — export `<batch>Moves: Record<string, Move>`, keyed by the
  **exact** exercise name (case matters for the key; names are listed in your task).
- `src/ui/cat/props/<batch>.tsx` — export `<batch>Props: Record<string, PropComponent>`. Prefix
  every prop kind with your batch name (e.g. `bench.flat`, `cable.stack`) so batches never clash.

Three other agents are editing the other batch files at the same time. Do not touch any other
file. If the rig truly cannot express a pose, do the best approximation you can and describe the
rig change you would want in your final report — do not edit rig.ts, frame.ts or CatCoach.tsx.

Keep your files compiling at every save: other agents share the same dev server, and a syntax
error in your file blanks the lab page for everyone. Check with
`npx tsc --noEmit -p . 2>&1 | grep -E "moves/<batch>|props/<batch>"` (errors in other agents'
files are not yours to fix).

## How to look at your work

An Expo web dev server is already running on http://localhost:8090 with file watching. Do not
start, stop or restart it. The dev page `/cat-lab` draws cats:

- `/cat-lab?ex=Bench%20press&ts=0,0.25,0.5,0.75` — one exercise frozen at those loop times
- `/cat-lab?ex=Dip|Pull-up&ts=0.5` — several exercises, names split by `|`
- add `&theme=dark` to check dark mode, `&w=200` to change each cat's width

Screenshot script (uses system Chrome via Playwright, waits for the page to render):

```
/private/tmp/claude-501/-Users-arkajyotiadhikary-code-gym-log/75050684-7dab-4461-b0ee-221ebbe26675/scratchpad/lab.sh OUT.png "QUERY" [width] [height]
```

Write screenshots into your own folder:
`/private/tmp/claude-501/-Users-arkajyotiadhikary-code-gym-log/75050684-7dab-4461-b0ee-221ebbe26675/scratchpad/<batch>/`.
Then open the PNG with the Read tool to look at it. If the page fails to render because of an
error in another batch's file, wait a minute and retry. Allow about two seconds after a save for
the server to rebuild.

Loop: write a move → screenshot 4–6 times across the loop → fix what looks wrong (limbs bending
the wrong way, paws missing the bar, feet sliding, cat clipping the stage, the motion not reading
as the exercise) → repeat. Then check `still`, dark mode, and a `w=60` small size.

## Quality bar

- A gym-goer must recognise the exercise from the motion alone.
- Correct form: neutral spine where it should be, full range of motion, the right joint moves.
- The loop is seamless, with a slow controlled lowering and a snappier lift, like core.ts.
- Props (benches, cable stacks, machines, pull-up bar) are simple flat flyer shapes: thick ink
  outline (strokeWidth 6–8), flat fills from the colour set, no gradients. Small and neat, never
  stealing attention from the cat.
- Muscles: nothing to do — they light up automatically from exerciseInfo.

## Rules

- No git commits, pushes, branches or stashes. No package installs. No edits outside your two files.
- When done, run the tsc check above and report: which exercises you finished, anything that
  looks weak, and any rig change you would want. Include the path of a final contact-sheet
  screenshot showing every exercise in your batch at 2–3 loop times.
