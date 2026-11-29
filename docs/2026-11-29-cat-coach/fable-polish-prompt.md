# Prompt: polish the cat coach animations and design

You are polishing a prototype for GitHub issue #16 in the Gym Log app (repo: /Users/arkajyotiadhikary/code/gym-log, an Expo / React Native workout tracker). The issue wants an original kawaii (cute, Japanese style) muscular cat that demonstrates each exercise in a short loop, with the worked muscles highlighted. Main muscles in strong red, helper muscles in light pink. It must follow the app's bold "Japanese flyer" look: thick black outlines, flat colours, red #E60012 and yellow #FFE100, cream ground, halftone dots, Dela Gothic One display font. Colour tokens live in src/ui/theme.ts and docs/2026-11-28-japanese-redesign/flyer-mockup.html.

## The file

Everything is in one standalone HTML file:
/Users/arkajyotiadhikary/code/gym-log/docs/2026-11-29-cat-coach/cat-prototype.html

How it works (keep this design, it is the whole point):
- The cat is a code-driven SVG "puppet": about a dozen flat body parts (torso, thigh, shin, foot, upper arm, forearm with paw, head) defined once in `<defs>`. Each part is drawn in its own local frame and rotated at its joint every frame via `data-seg` groups.
- Each exercise in the `EXERCISES` object is only data: keyframes of joint angles (shin, thigh, torso, head, headX) plus an arm spec. The arm is either `fk` (upper/forearm angles) or `ik` (the paw goes to a target point in the `torso`, `shoulder` or `world` frame, and a two-bone `reach()` solves the elbow; `bend` picks the elbow side). `gear` is `barbell` or `dumbbell`.
- Outlines use a multi-pass trick: the same shapes are drawn via `<use>` as a sticker pass (yellow edge in dark mode only), a thick black ink pass, then a fur fill pass. This merges the torso and legs into one silhouette with no seams. The near arm and head are separate layers on top. The far arm and leg are offset copies in a darker fur colour.
- Muscles are `.m` paths tagged `data-m="quads"` etc. The `.main` / `.helper` classes are toggled per exercise.
- While the cat pushes (the `effort` window), the eye squints to `><`, a sweat drop shows, and the background burst brightens.
- URL params for screenshots: `?ex=squat&t=0.5&theme=dark` freezes the loop at time t (0 to 1). Exercise keys: squat, ohp, deadlift, dbpress, dbcurl, curl.

## How to see your work

You cannot judge art without looking at it. Screenshot after every change.
- `/private/tmp/claude-501/-Users-arkajyotiadhikary-code-gym-log/75050684-7dab-4461-b0ee-221ebbe26675/scratchpad/shots.sh OUTDIR "squat 0.5 light" "ohp 0.3 dark" ...` renders each spec with headless Chrome to OUTDIR/<ex>-<t>-<theme>.png (460x600).
- `python3 /private/tmp/claude-501/-Users-arkajyotiadhikary-code-gym-log/75050684-7dab-4461-b0ee-221ebbe26675/scratchpad/sheet.py out.png a.png b.png ...` crops the stage from each shot and joins them side by side. Then view out.png with the Read tool.
- If the scratchpad scripts are gone, recreate them: headless Chrome is at "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" (flags: --headless=new --hide-scrollbars --window-size=460,600 --virtual-time-budget=2500 --screenshot=PATH URL). PIL is installed.
- Check several time points per move (start, middle of the lift, the hardest point, the way back), and both themes.

## Known problems to fix

Design:
1. The legs look thin next to the big chest and arms. Make the cat read as a strong, stocky, chibi bodybuilder (big head, broad chest, thick limbs), still cute.
2. The unworked muscle lines (thin grey strokes) look like messy scribbles at small size. Simplify them or make them cleaner, so the red and pink worked muscles stand out.
3. The far leg shows as a beige strip beside the near leg. It looks like a ghost or a printing error. Make the depth read better.
4. The dumbbells are small next to the paws. The barbell plates are fine, but check that they read well in every move.
5. The face was just made kawaii (big sparkly eye, ω mouth, blush, round ears, headband with 力). Keep that character. Small improvements are welcome, but do not redesign it.

Animation:
6. Motion is plain eased interpolation between poses. Add life: a little anticipation before the push, a soft settle at the end, secondary motion (ears, tail, headband ribbons lagging a beat), maybe a tiny squash or bounce. It must still be correct, readable lifting form, not cartoon chaos.
7. Overhead press: at the top, the arm and bar cover the face. Find a cleaner path or pose (head moving back as the bar passes, then "head through" at lockout).
8. Deadlift start looks hunched, because the chibi arms are short. Aim for a flat back, hips higher than the knees, shoulders over the bar, and the bar close to the shins. Lengthening the arms a little is allowed if it helps every move.
9. Squat: the near arm holding the bar on the back reads like a raised fist. Make the grip on the bar clear.
10. Curls: the arm is pressed flat against the torso and hard to read. Keep the elbow pinned at the side, but make the forearm and biceps easy to see.
11. Check every move's form against how a coach would teach it: bar path over mid-foot for squat and deadlift, neutral spine, and so on.

## Rules

- Keep it one self-contained HTML file. No new libraries. The only external resource allowed is the Google Fonts link already there.
- Keep the puppet idea: one drawing set, and exercises as data. Do not hand-draw per-exercise art or frames.
- Keep the theme tokens, light and dark mode, the Reduce motion and Slow buttons, and the `?ex=&t=&theme=` params.
- The character must stay original. Do not base it on any existing mascot or brand.
- Do not touch any other file in the repo. Do not commit or push.

## When done, report

- What you changed, per numbered item above, in short plain sentences.
- Anything you tried and rejected, and why.
- Absolute paths to 2 or 3 final contact-sheet PNGs that show the moves at their key poses, in light and dark mode.
- Anything still weak that you would fix next.
