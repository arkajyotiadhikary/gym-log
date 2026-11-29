/**
 * Moves for the "machines" batch of exercises. Keyed by the exact built-in name (see src/logic/exerciseInfo.ts).
 * See src/logic/cat/rig.ts for what the pose numbers mean, and core.ts for worked examples.
 *
 * Every point here is written in stage units (floor at y = 377) and turned into the rig's
 * "measured from ANCHOR" numbers by the small helpers below. The machines are props, and each
 * prop gets the same stage points through its spec, so the cat and its machine always line up.
 */
import { ANCHOR, LIMBS, rad, reach, type ArmSpec, type LegSpec, type Move, type PoseInput, type Vec } from '../rig';

const ik = (frame: ArmSpec['frame'], tx: number, ty: number, bend: number, more: Partial<ArmSpec> = {}) =>
  ({ mode: 'ik', frame, tx, ty, bend, ...more }) as const;
/** An arm whose paw stays on a stage point. */
const grip = (p: Vec, bend: number, more: Partial<ArmSpec> = {}) => ik('world', p.x - ANCHOR.x, p.y - ANCHOR.y, bend, more);
const legFk = (thigh: number, shin: number, foot: number): Partial<LegSpec> => ({ mode: 'fk', thigh, shin, foot });
const legIk = (ankle: Vec, foot: number): Partial<LegSpec> => ({ mode: 'ik', ax: ankle.x - ANCHOR.x, ay: ankle.y - ANCHOR.y, bend: -1, foot });
const hipAt = (p: Vec) => ({ base: 'hip', hipX: p.x - ANCHOR.x, hipY: p.y - ANCHOR.y }) as const;
/** A point of the trunk (given in its own frame) as an offset from the hip, for a torso angle. */
const turned = (x: number, y: number, a: number): Vec => ({
  x: x * Math.cos(rad(a)) - y * Math.sin(rad(a)),
  y: x * Math.sin(rad(a)) + y * Math.cos(rad(a)),
});
/** The hip that puts the shoulder on a stage point, for a torso angle. */
const hipUnderShoulder = (shoulder: Vec, torso: number) => {
  const o = turned(2, -80, torso);
  return { ...hipAt({ x: shoulder.x - o.x, y: shoulder.y - o.y }), torso };
};

// ---------- Pull-up: the paws stay on the bar and the body rises ----------
const PULL_BAR: Vec = { x: 204, y: 84 };
const pullArm = (lenUpper: number) => grip(PULL_BAR, -1, { lenUpper });
const pullHang: PoseInput = {
  ...hipUnderShoulder({ x: 203, y: PULL_BAR.y + 100 }, 3),
  head: -6, arm: pullArm(1), leg: legFk(-6, 78, 48),
};
const pullSet: PoseInput = {
  ...hipUnderShoulder({ x: 202, y: PULL_BAR.y + 95 }, 1),
  head: -10, shrug: -4, arm: pullArm(1), leg: legFk(-8, 80, 48),
};
// Seen from the side, the elbows of a wide grip point at the viewer, so the upper arm is drawn short.
const pullTop: PoseInput = {
  ...hipUnderShoulder({ x: 197, y: PULL_BAR.y + 17 }, -9),
  head: -8, shrug: 3, arm: pullArm(0.7), leg: legFk(-20, 66, 40),
};

// ---------- Dip: the paws stay on the bars, the body sinks between them ----------
const DIP_PAW: Vec = { x: 200, y: 264 };
const dipArm = grip(DIP_PAW, 1);
// The arms hang straight down from the shoulder, and the trunk leans forward so the arm shows beside it.
const dipTop: PoseInput = {
  ...hipUnderShoulder({ x: DIP_PAW.x + 2, y: DIP_PAW.y - 103 }, 20),
  head: 8, arm: dipArm, leg: legFk(-8, 84, 30),
};
const dipBrace: PoseInput = {
  ...hipUnderShoulder({ x: DIP_PAW.x + 3, y: DIP_PAW.y - 100 }, 22),
  head: 8, arm: dipArm, leg: legFk(-8, 86, 30),
};
// Bottom: the upper arm is about level, the elbow points back.
const dipBottom: PoseInput = {
  ...hipUnderShoulder({ x: DIP_PAW.x + 12, y: DIP_PAW.y - 62 }, 32),
  head: 12, arm: dipArm, leg: legFk(0, 92, 28),
};
const dipSink: PoseInput = {
  ...hipUnderShoulder({ x: DIP_PAW.x + 13, y: DIP_PAW.y - 59 }, 34),
  head: 14, arm: dipArm, leg: legFk(2, 94, 28),
};

// ---------- Back extension: legs locked on a 45 degree pad, the trunk hinges at the hip ----------
const HYPER_HIP: Vec = { x: 162, y: 270 };
const hyperArm = ik('torso', 24, -56, 1, { len: 0.62 });
const hyper = (torso: number, head: number): PoseInput => ({
  ...hipAt(HYPER_HIP), torso, head, leg: legFk(45, 45, 45), arm: hyperArm,
});

// ---------- Leg curl: lying face down, the shin curls the roller to the glutes ----------
const CURL_HIP: Vec = { x: 168, y: 272 };
const CURL_HANDLE: Vec = { x: 262, y: 318 };
const curl = (shin: number, head: number): PoseInput => ({
  ...hipAt(CURL_HIP), torso: 90, head, leg: legFk(90, shin, shin), arm: grip(CURL_HANDLE, -1, { len: 0.72 }),
});

// ---------- Leg extension: seated, the shin kicks the roller up ----------
const EXT_HIP: Vec = { x: 160, y: 284 };
const EXT_HANDLE: Vec = { x: 182, y: 302 };
const ext = (shin: number, torso: number, head: number): PoseInput => ({
  ...hipAt(EXT_HIP), torso, head, leg: legFk(-90, shin, shin * 0.9), arm: grip(EXT_HANDLE, 1),
});

// ---------- Leg press: lying back in the sled, the feet push the plate up a 45 degree track ----------
const PRESS_HIP: Vec = { x: 158, y: 330 };
const PRESS_TORSO = -38;
const pressHandle: Vec = { x: PRESS_HIP.x + 16, y: PRESS_HIP.y + 6 };
const press = (reachOut: number, head: number): PoseInput => ({
  ...hipAt(PRESS_HIP), torso: PRESS_TORSO, head,
  leg: legIk({ x: PRESS_HIP.x + reachOut * Math.SQRT1_2, y: PRESS_HIP.y - reachOut * Math.SQRT1_2 }, -135),
  arm: grip(pressHandle, 1),
});

// ---------- Seated calf raise: toes on a block, a pad on the knees, the heels rise and fall ----------
const CALF_HIP: Vec = { x: 150, y: 292 };
/** The ball of the foot stays here, on the block. */
const CALF_BALL: Vec = { x: 234, y: 346 };
const calf = (footTurn: number, torso: number, head: number): PoseInput => {
  const o = turned(32, 14, footTurn);
  const ankle = { x: CALF_BALL.x - o.x, y: CALF_BALL.y - o.y };
  const knee = reach(CALF_HIP, ankle, LIMBS.thigh, LIMBS.shin, -1).mid;
  return {
    ...hipAt(CALF_HIP), torso, head, leg: legIk(ankle, footTurn),
    arm: grip({ x: knee.x - 12, y: knee.y - 50 }, 1, { len: 0.7 }),
  };
};

export const machinesMoves: Record<string, Move> = {
  'Pull-up': {
    period: 3.6,
    gear: 'none',
    props: [{ kind: 'machines.pullupBar', x: PULL_BAR.x, y: PULL_BAR.y }],
    effort: [0.1, 0.44],
    still: 0.3,
    keys: [[0, pullHang], [0.1, pullSet], [0.42, pullTop, 'back'], [0.54, pullTop], [0.92, pullHang], [1, pullHang]],
  },
  Dip: {
    period: 3.4,
    gear: 'none',
    props: [{ kind: 'machines.dipBars', x: DIP_PAW.x, y: DIP_PAW.y }],
    effort: [0.56, 0.84],
    still: 0.5,
    keys: [[0, dipTop], [0.08, dipBrace], [0.5, dipBottom], [0.56, dipSink], [0.84, dipTop, 'back'], [1, dipTop]],
  },
  'Back extension': {
    period: 3.6,
    gear: 'none',
    props: [{ kind: 'machines.hyper', x: HYPER_HIP.x, y: HYPER_HIP.y }],
    effort: [0.54, 0.82],
    still: 0.5,
    keys: [
      [0, hyper(45, 28)], [0.08, hyper(44, 26)], [0.48, hyper(98, 62)], [0.54, hyper(100, 64)],
      [0.82, hyper(45, 28), 'out'], [1, hyper(45, 28)],
    ],
  },
  'Leg curl': {
    period: 3.2,
    gear: 'none',
    props: [{ kind: 'machines.curlBench', x: CURL_HIP.x, y: CURL_HIP.y, hx: CURL_HANDLE.x, hy: CURL_HANDLE.y }],
    effort: [0.1, 0.44],
    still: 0.46,
    keys: [
      [0, curl(92, 28)], [0.1, curl(88, 30)], [0.44, curl(198, 24), 'back'], [0.55, curl(202, 23)],
      [0.92, curl(92, 28)], [1, curl(92, 28)],
    ],
  },
  'Leg extension': {
    period: 3.2,
    gear: 'none',
    props: [{ kind: 'machines.extSeat', x: EXT_HIP.x, y: EXT_HIP.y, hx: EXT_HANDLE.x, hy: EXT_HANDLE.y }],
    effort: [0.1, 0.44],
    still: 0.46,
    keys: [
      [0, ext(14, -12, 0)], [0.1, ext(18, -11, 2)], [0.44, ext(-84, -13, -3), 'back'], [0.55, ext(-87, -13, -3)],
      [0.92, ext(14, -12, 0)], [1, ext(14, -12, 0)],
    ],
  },
  'Leg press': {
    period: 3.6,
    gear: 'none',
    props: [{ kind: 'machines.sled', x: PRESS_HIP.x, y: PRESS_HIP.y, torso: PRESS_TORSO }],
    effort: [0.56, 0.84],
    still: 0.5,
    keys: [
      [0, press(89, -14)], [0.08, press(90, -16)], [0.5, press(54, -8)], [0.56, press(51, -7)],
      [0.84, press(89, -14), 'out'], [1, press(89, -14)],
    ],
  },
  'Seated calf raise': {
    period: 2.8,
    gear: 'none',
    props: [{ kind: 'machines.calf', x: CALF_HIP.x, y: CALF_HIP.y, bx: CALF_BALL.x, by: CALF_BALL.y }],
    effort: [0.12, 0.44],
    still: 0.46,
    keys: [
      [0, calf(-8, 6, 4)], [0.12, calf(-13, 7, 6)], [0.42, calf(30, 5, 1), 'back'], [0.56, calf(32, 5, 0)],
      [0.92, calf(-8, 6, 4)], [1, calf(-8, 6, 4)],
    ],
  },
};
