/**
 * Moves for the "bench" batch of exercises. Keyed by the exact built-in name (see src/logic/exerciseInfo.ts).
 * See src/logic/cat/rig.ts for what the pose numbers mean, and core.ts for worked examples.
 *
 * A lying cat is the hip base with the torso turned -90 (face up, head to the left), feet planted
 * on the floor to the right. The bench props are placed from the same hip numbers.
 */
import { ANCHOR, type ArmSpec, type LegSpec, type Move, type PoseInput, type PropSpec } from '../rig';

const ik = (frame: ArmSpec['frame'], tx: number, ty: number, bend: number, more: Partial<ArmSpec> = {}) =>
  ({ mode: 'ik', frame, tx, ty, bend, ...more }) as const;
const fk = (ua: number, fa: number, more: Partial<ArmSpec> = {}) => ({ mode: 'fk', ua, fa, ...more }) as const;
const planted = (ax: number, more: Partial<LegSpec> = {}) => ({ mode: 'ik', ax, ay: 0, bend: -1, ...more }) as const;

// ---------- lying flat ----------
const FLAT = { hipX: 60, hipY: -74 };
const flat = (more: PoseInput): PoseInput => ({ base: 'hip', ...FLAT, torso: -90, head: -86, leg: planted(108), ...more });
const flatBench = (hipX: number): PropSpec => ({
  kind: 'bench.flat',
  x: ANCHOR.x + hipX - 186,
  y: ANCHOR.y + FLAT.hipY + 37,
  w: 208,
  pads: 'mid',
});

// Elbows flare out to the side at the bottom, so the upper arm is drawn short.
const bpTop = flat({ arm: ik('shoulder', 2, -101, 1) });
const bpBrace = flat({ head: -88, arm: ik('shoulder', 2, -98, 1) });
const bpBottom = flat({ torso: -91, head: -84, arm: ik('shoulder', 18, -50, 1, { lenUpper: 0.42 }) });
const bpPause = flat({ torso: -92, head: -83, arm: ik('shoulder', 18, -47, 1, { lenUpper: 0.42 }) });

// Narrow grip: the elbows stay tucked along the ribs, so the upper arm stays long and the bar meets the lower chest.
const cgTop = flat({ arm: ik('shoulder', 4, -101, 1) });
const cgBrace = flat({ head: -88, arm: ik('shoulder', 5, -98, 1) });
const cgBottom = flat({ torso: -91, head: -84, arm: ik('shoulder', 30, -47, 1, { lenUpper: 0.78 }) });
const cgPause = flat({ torso: -92, head: -83, arm: ik('shoulder', 31, -44, 1, { lenUpper: 0.78 }) });

// The arms open out to the sides (towards the viewer), so the whole arm is drawn short at the bottom.
const flyTop = flat({ arm: ik('shoulder', 4, -97, 1), farArm: ik('shoulder', 2, -97, 1) });
const flySqueeze = flat({ head: -88, arm: ik('shoulder', 4, -100, 1), farArm: ik('shoulder', 2, -100, 1) });
// Seen a little from above: the near paw drops in front of the bench and the far paw stays high, so the arms read as wide open.
const flyOpen = flat({ torso: -92, head: -83, arm: ik('shoulder', 14, 0, 1, { len: 0.46 }), farArm: ik('shoulder', -6, -57, 1, { len: 0.62 }) });
const flyStretch = flat({ torso: -93, head: -82, arm: ik('shoulder', 15, 4, 1, { len: 0.44 }), farArm: ik('shoulder', -7, -54, 1, { len: 0.6 }) });

const PULL_X = 68;
const pull = (more: PoseInput) => flat({ hipX: PULL_X, leg: planted(116), ...more });
const poTop = pull({ arm: fk(183, 194) });
const poBack = pull({ torso: -92, head: -82, arm: fk(256, 290) });
const poStretch = pull({ torso: -93, head: -81, arm: fk(260, 296) });

const skTop = flat({ arm: fk(192, 190) });
const skLoad = flat({ head: -88, arm: fk(194, 196) });
const skDown = flat({ head: -84, arm: fk(196, 268) });
const skDeep = flat({ head: -83, arm: fk(197, 272) });

// ---------- incline bench ----------
const INC = { hipX: 50, hipY: -42, tilt: -56 };
const incline = (more: PoseInput): PoseInput => ({ base: 'hip', hipX: INC.hipX, hipY: INC.hipY, torso: INC.tilt, head: -44, leg: planted(112), ...more });
const inclineBench = (at: { hipX: number; hipY: number; tilt: number }, len: number): PropSpec => ({
  kind: 'bench.incline',
  x: ANCHOR.x + at.hipX,
  y: ANCHOR.y + at.hipY,
  tilt: at.tilt,
  len,
  pads: 'mid',
});

const ibTop = incline({ arm: ik('shoulder', 2, -101, 1) });
const ibBrace = incline({ head: -46, arm: ik('shoulder', 2, -98, 1) });
const ibBottom = incline({ head: -42, arm: ik('shoulder', 30, -40, 1, { lenUpper: 0.42 }) });
const ibPause = incline({ head: -41, arm: ik('shoulder', 31, -37, 1, { lenUpper: 0.42 }) });

const idTop = incline({ arm: ik('shoulder', 0, -100, 1) });
const idBrace = incline({ head: -46, arm: ik('shoulder', 0, -97, 1) });
const idBottom = incline({ head: -42, arm: ik('shoulder', 14, -30, 1, { lenUpper: 0.42 }) });
const idPause = incline({ head: -41, arm: ik('shoulder', 15, -27, 1, { lenUpper: 0.42 }) });

// Sitting back on a steeper bench: the arms hang straight down behind the body and only the elbow moves.
const CURL = { hipX: 44, hipY: -50, tilt: -34 };
const curl = (more: PoseInput): PoseInput => ({ base: 'hip', hipX: CURL.hipX, hipY: CURL.hipY, torso: CURL.tilt, head: -20, leg: planted(104), ...more });
const icDown = curl({ arm: fk(-3, 12) });
const icLoad = curl({ head: -18, arm: fk(-5, 4) });
const icUp = curl({ head: -23, arm: fk(2, 146) });
const icSqueeze = curl({ head: -22, arm: fk(3, 151) });

// ---------- one-arm row ----------
// Far knee and far paw on the bench, near foot on the floor, back flat.
const rowBase = (more: PoseInput): PoseInput => ({
  base: 'hip',
  hipX: -44,
  hipY: -92,
  torso: 80,
  head: 42,
  leg: planted(-52),
  farLeg: { mode: 'fk', thigh: -40, shin: 88, foot: 150 },
  farArm: ik('world', 44, -50, 1, { len: 0.62 }),
  ...more,
});
const rowHang = rowBase({ arm: ik('shoulder', 6, 90, 1) });
const rowReach = rowBase({ torso: 82, head: 44, shrug: -5, arm: ik('shoulder', 9, 97, 1) });
const rowTop = rowBase({ torso: 77, head: 39, shrug: 5, arm: ik('shoulder', -42, 42, 1) });
const rowSqueeze = rowBase({ torso: 76, head: 38, shrug: 6, arm: ik('shoulder', -45, 39, 1) });

const pressKeys = (top: PoseInput, brace: PoseInput, bottom: PoseInput, pause: PoseInput): Move['keys'] => [
  [0, top], [0.08, brace], [0.48, bottom], [0.56, pause], [0.84, top, 'back'], [1, top],
];

export const benchMoves: Record<string, Move> = {
  'Bench press': {
    period: 3.6,
    gear: 'barbell',
    props: [flatBench(FLAT.hipX)],
    effort: [0.56, 0.84],
    still: 0.7,
    keys: pressKeys(bpTop, bpBrace, bpBottom, bpPause),
  },
  'Close-grip bench press': {
    period: 3.6,
    gear: 'barbell',
    props: [flatBench(FLAT.hipX)],
    effort: [0.56, 0.84],
    still: 0.5,
    keys: pressKeys(cgTop, cgBrace, cgBottom, cgPause),
  },
  'Incline bench press': {
    period: 3.6,
    gear: 'barbell',
    props: [inclineBench(INC, 124)],
    effort: [0.56, 0.84],
    still: 0.7,
    keys: pressKeys(ibTop, ibBrace, ibBottom, ibPause),
  },
  'Incline dumbbell press': {
    period: 3.4,
    gear: 'dumbbell',
    props: [inclineBench(INC, 124)],
    effort: [0.56, 0.84],
    still: 0.7,
    keys: pressKeys(idTop, idBrace, idBottom, idPause),
  },
  'Dumbbell fly': {
    period: 3.6,
    gear: 'dumbbell',
    props: [flatBench(FLAT.hipX)],
    effort: [0.56, 0.86],
    still: 0.7,
    keys: [[0, flyTop], [0.08, flySqueeze], [0.48, flyOpen], [0.56, flyStretch], [0.86, flyTop, 'out'], [1, flyTop]],
  },
  'Dumbbell pullover': {
    period: 3.8,
    gear: 'none',
    props: [flatBench(PULL_X), { kind: 'bench.dumbbell', along: 1 }],
    effort: [0.54, 0.86],
    still: 0.25,
    keys: [[0, poTop], [0.46, poBack], [0.54, poStretch], [0.86, poTop, 'out'], [1, poTop]],
  },
  'Skull crusher': {
    period: 3.2,
    gear: 'barbell',
    view: -1, // the near plate ends up past the top of the head, so the face stays in view
    props: [flatBench(FLAT.hipX)],
    effort: [0.54, 0.84],
    still: 0.7,
    keys: [[0, skTop], [0.08, skLoad], [0.46, skDown], [0.54, skDeep], [0.84, skTop, 'back'], [1, skTop]],
  },
  'Incline dumbbell curl': {
    period: 3.0,
    gear: 'dumbbell',
    props: [inclineBench(CURL, 112)],
    effort: [0.12, 0.46],
    still: 0.46,
    keys: [[0, icDown], [0.12, icLoad], [0.46, icUp, 'back'], [0.56, icSqueeze], [0.92, icDown], [1, icDown]],
  },
  'One-arm dumbbell row': {
    period: 3.0,
    gear: 'none',
    props: [{ kind: 'bench.flat', x: 96, y: 326, w: 170 }, { kind: 'bench.dumbbell' }],
    effort: [0.12, 0.44],
    still: 0.44,
    keys: [[0, rowHang], [0.12, rowReach], [0.44, rowTop, 'back'], [0.56, rowSqueeze], [0.92, rowHang], [1, rowHang]],
  },
};
