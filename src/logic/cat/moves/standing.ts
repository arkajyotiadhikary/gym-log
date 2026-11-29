/**
 * Moves for the "standing" batch of exercises. Keyed by the exact built-in name (see src/logic/exerciseInfo.ts).
 * See src/logic/cat/rig.ts for what the pose numbers mean, and core.ts for worked examples.
 */
import { LIMBS, SHOULDER_LOCAL, deg, rad, toWorld, type ArmSpec, type Move, type PoseInput } from '../rig';

const ik = (frame: ArmSpec['frame'], tx: number, ty: number, bend: number, more: Partial<ArmSpec> = {}) =>
  ({ mode: 'ik', frame, tx, ty, bend, ...more }) as const;
const fk = (ua: number, fa: number, more: Partial<ArmSpec> = {}) => ({ mode: 'fk', ua, fa, ...more }) as const;

// ---------- helpers: all distances are measured from ANCHOR, like the rig's "world" points ----------

/** The ball of the foot, measured from the ankle, when the foot is flat. */
const BALL = { x: 36, y: 14 };

/** How far the ankle moves when the heel lifts by `turn` degrees and the ball of the foot stays put. */
function heel(turn: number) {
  const c = Math.cos(rad(turn));
  const s = Math.sin(rad(turn));
  return { x: BALL.x - (BALL.x * c - BALL.y * s), y: BALL.y - (BALL.x * s + BALL.y * c) };
}

/** Near-leg angles that put the hip at (hx, hy) with the ankle at (ax, ay), knee forward. */
function stand(hx: number, hy: number, ax = 0, ay = 0, foot = 0) {
  const vx = hx - ax;
  const vy = hy - ay;
  const d = Math.min(Math.hypot(vx, vy), LIMBS.shin + LIMBS.thigh - 0.5);
  const k = Math.acos((LIMBS.shin ** 2 + d ** 2 - LIMBS.thigh ** 2) / (2 * LIMBS.shin * d));
  const shin = deg(Math.atan2(vx, -vy) + k);
  const kx = ax + Math.sin(rad(shin)) * LIMBS.shin;
  const ky = ay - Math.cos(rad(shin)) * LIMBS.shin;
  return { ankleX: ax, ankleY: ay, foot, shin, thigh: deg(Math.atan2(hx - kx, -(hy - ky))) };
}

/** Where the shoulder is (from ANCHOR) for a feet-based pose. */
function shoulderOf(p: PoseInput) {
  const up = (a: number, len: number) => ({ x: Math.sin(rad(a)) * len, y: -Math.cos(rad(a)) * len });
  const knee = up(p.shin ?? 0, LIMBS.shin);
  const th = up(p.thigh ?? 0, LIMBS.thigh);
  const hip = { x: (p.ankleX ?? 0) + knee.x + th.x, y: (p.ankleY ?? 0) + knee.y + th.y };
  return toWorld({ x: SHOULDER_LOCAL.x, y: SHOULDER_LOCAL.y - (p.shrug ?? 0) }, hip, p.torso ?? 0);
}

const farFoot = (ax: number, ay: number, foot = 0) => ({ mode: 'ik', ax, ay, foot, bend: -1 }) as const;

// ---------- Front squat: bar on the front of the shoulders, elbows high, chest up ----------
const rack = fk(95, -102, { len: 0.7 });
const fsTop = { shin: 5, thigh: 3, torso: 3, head: 0, arm: rack };
const fsBrace = { shin: 4, thigh: 3, torso: 1, head: -3, arm: rack };
const fsBottom = { shin: 34, thigh: -98, torso: 14, head: 4, arm: rack };
const fsSink = { shin: 36, thigh: -103, torso: 16, head: 6, arm: rack };

// ---------- Romanian deadlift: soft knees, hips go back, bar slides down the legs ----------
const rdlTop = { shin: 2, thigh: -3, torso: 0, head: 0, arm: ik('world', 20, -79, 1) };
const rdlBrace = { shin: 2, thigh: -4, torso: -2, head: -2, arm: ik('world', 20, -79, 1) };
const rdlMid = { shin: 3, thigh: -18, torso: 34, head: 18, arm: ik('world', 24, -57, 1) };
const rdlBottom = { shin: 3, thigh: -29, torso: 63, head: 36, arm: ik('world', 28, -30, 1) };

// ---------- Barbell row: hinged about 45 degrees, bar pulled to the belly ----------
const rowLegs = { shin: 10, thigh: -36, torso: 52, head: 30 };
const rowHang = { ...rowLegs, arm: ik('world', 40, -36, -1) };
const rowLoad = { ...rowLegs, torso: 54, head: 31, arm: ik('world', 41, -34, -1) };
const rowTop = { ...rowLegs, torso: 48, head: 26, arm: ik('world', 25, -99, -1) };
const rowSqueeze = { ...rowLegs, torso: 47, head: 25, arm: ik('world', 24, -103, -1) };

// ---------- Barbell shrug: arms stay long, only the shoulders rise ----------
const shrugDown = { torso: 2, head: 1, shrug: -3, arm: fk(6, 8) };
const shrugUp = { torso: 0, head: -3, headY: 4, shrug: 15, arm: fk(6, 8) };
const shrugHold = { torso: 0, head: -4, headY: 5, shrug: 17, arm: fk(6, 8) };

// ---------- Upright row: bar rises to the chest, elbows lead and end high ----------
const urDown = { torso: 2, arm: ik('shoulder', 16, 97, -1) };
const urLoad = { torso: 3, head: 2, arm: ik('shoulder', 16, 99, -1) };
const urTop = { torso: -1, head: -4, shrug: 8, arm: ik('shoulder', 22, 31, -1, { len: 0.7, lenUpper: 0.5 }) };
const urHold = { torso: -1, head: -5, shrug: 10, arm: ik('shoulder', 22, 28, -1, { len: 0.7, lenUpper: 0.5 }) };

// ---------- Power clean: floor, explode, catch in the front rack ----------
const tip = heel(26);
const pcFloorLegs = { shin: 12, thigh: -50, torso: 48, head: 30 };
const pcFloor = { ...pcFloorLegs, arm: ik('world', 23, -30, 1) };
const pcSlack = { shin: 12, thigh: -53, torso: 45, head: 25, arm: ik('world', 23, -30, 1) };
const pcKnee = { shin: 5, thigh: -32, torso: 40, head: 20, arm: ik('world', 23, -56, 1) };
const pcExtendLegs = {
  shin: -3, thigh: 1, torso: -10, head: -8, shrug: 12,
  ankleX: tip.x, ankleY: tip.y, foot: 26,
  farLeg: farFoot(-22 + tip.x, -4 + tip.y, 26),
};
const pcExtend = { ...pcExtendLegs, arm: ik('world', 24, -112, 1) };
const pcCatchLegs = { shin: 22, thigh: -58, torso: 9, head: 2 };
const pcStandLegs = { shin: 4, thigh: 2, torso: 2, head: 0 };
const rackAt = (legs: PoseInput) => {
  const s = shoulderOf(legs);
  return ik('world', s.x + 4, s.y - 13, 1, { len: 0.7 });
};
const pcCatch = { ...pcCatchLegs, arm: rackAt(pcCatchLegs) };
const pcStand = { ...pcStandLegs, arm: rackAt(pcStandLegs) };
const pcHang = { shin: 2, thigh: -2, torso: 2, head: 0, arm: ik('world', 20, -78, 1) };

// ---------- Lunges ----------
const backHeel = heel(45);
const lungeBar = ik('torso', -13, -91, -1, { len: 0.72 });
// Split stance: the near foot is in front, the far foot stays back on its toes.
const FRONT = 34;
const BACK = -74;
const blTop = {
  ...stand(FRONT - 40, -88, FRONT), torso: 3, head: 0, arm: lungeBar,
  farLeg: farFoot(BACK + heel(22).x, -4 + heel(22).y, 22),
};
const blBrace = { ...blTop, ...stand(FRONT - 40, -87, FRONT), torso: 2, head: -3 };
const blBottom = {
  ...stand(FRONT - 38, -54, FRONT), torso: 7, head: 3, arm: lungeBar,
  farLeg: farFoot(BACK + backHeel.x, -4 + backHeel.y, 45),
};
const blSink = { ...blBottom, ...stand(FRONT - 38, -51, FRONT), torso: 8, head: 5 };

// Walking lunge: the cat cannot leave the stage, so it steps forward, comes back, and swaps legs.
const START = -28;
const hang = fk(3, 9);
const hangFar = fk(-4, 6);
const wlArms = { arm: hang, farArm: hangFar };
const wlStand = { ...stand(START, -95, START), torso: 2, head: 0, ...wlArms, farLeg: farFoot(START - 22, -4) };
// near leg steps out
const N = START + 84;
const wlNearAir = { ...stand(START + 12, -93, START + 40, -16, -8), torso: 4, head: 0, ...wlArms, farLeg: farFoot(START - 22, -4) };
const wlNearPlant = {
  ...stand(N - 52, -86, N), torso: 5, head: 1, ...wlArms,
  farLeg: farFoot(START - 22 + heel(20).x, -4 + heel(20).y, 20),
};
const wlNearLow = {
  ...stand(N - 38, -54, N), torso: 7, head: 3, ...wlArms,
  farLeg: farFoot(START - 22 + backHeel.x, -4 + backHeel.y, 45),
};
const wlNearSink = { ...wlNearLow, ...stand(N - 38, -51, N), torso: 8, head: 5 };
// far leg steps out, the near foot stays back on its toes
const F = START + 92;
const wlFarAir = { ...stand(START + 12, -93, START), torso: 4, head: 0, ...wlArms, farLeg: farFoot(START + 26, -20, -8) };
const wlFarPlant = {
  ...stand(F - 56, -86, START + heel(20).x, heel(20).y, 20), torso: 5, head: 1, ...wlArms,
  farLeg: farFoot(F, -4),
};
const wlFarLow = {
  ...stand(F - 36, -55, START + backHeel.x, backHeel.y, 45), torso: 7, head: 3, ...wlArms,
  farLeg: farFoot(F, -4),
};
const wlFarSink = { ...wlFarLow, ...stand(F - 36, -52, START + backHeel.x, backHeel.y, 45), torso: 8, head: 5 };

// ---------- Hammer curl: thumbs up, the dumbbell stays in line with the forearm's side ----------
const hcDown = { torso: 3, arm: fk(5, 14) };
const hcLoad = { torso: 5, head: 2, arm: fk(3, 8) };
const hcUp = { torso: 1, head: -3, arm: fk(12, 128) };
const hcSqueeze = { torso: 1, head: -2, arm: fk(13, 133) };

// ---------- Lateral raise: arms go out to the sides. Seen from the side, the near arm comes at the
// viewer and the far arm goes away, so both are drawn short along the same slant as a barbell. ----------
const lrDown = { torso: 4, head: 1, arm: fk(10, 22, { len: 1 }), farArm: fk(-2, 10, { len: 1 }) };
const lrLoad = { torso: 5, head: 2, arm: fk(8, 18, { len: 1 }), farArm: fk(-3, 8, { len: 1 }) };
const lrTop = { torso: 0, head: -3, shrug: 4, arm: fk(76, 88, { len: 0.58 }), farArm: fk(-96, -104, { len: 0.5 }) };
const lrHold = { torso: 0, head: -4, shrug: 5, arm: fk(79, 90, { len: 0.58 }), farArm: fk(-98, -105, { len: 0.5 }) };

// ---------- Calf raise: toes on a low step, heels drop below it and then rise high ----------
const STEP = 14;
const calf = (turn: number, more: PoseInput) => {
  const h = heel(turn);
  return {
    ankleX: h.x, ankleY: -STEP + h.y, foot: turn, shin: 0, thigh: 0,
    farLeg: farFoot(-22 + h.x, -4 - STEP + h.y, turn),
    arm: fk(4, 10),
    ...more,
  };
};
const crLow = calf(-12, { torso: 3, head: 1, shin: 3, thigh: -2 });
const crTop = calf(30, { torso: 0, head: -3, shin: -3, thigh: 1 });
const crHold = calf(33, { torso: 0, head: -4, shin: -3, thigh: 1 });

export const standingMoves: Record<string, Move> = {
  'Front squat': {
    period: 3.6,
    gear: 'barbell',
    effort: [0.55, 0.84],
    still: 0.5,
    keys: [[0, fsTop], [0.09, fsBrace], [0.46, fsBottom], [0.55, fsSink], [0.84, fsTop, 'back'], [1, fsTop]],
  },
  'Romanian deadlift': {
    period: 3.8,
    gear: 'barbell',
    effort: [0.56, 0.84],
    still: 0.5,
    keys: [
      [0, rdlTop], [0.08, rdlBrace], [0.28, rdlMid, 'in'], [0.48, rdlBottom, 'out'], [0.56, rdlBottom],
      [0.7, rdlMid, 'in'], [0.84, rdlTop, 'out'], [1, rdlTop],
    ],
  },
  'Barbell row': {
    period: 3.0,
    gear: 'barbell',
    effort: [0.12, 0.42],
    still: 0.46,
    keys: [[0, rowHang], [0.12, rowLoad], [0.42, rowTop, 'back'], [0.54, rowSqueeze], [0.92, rowHang], [1, rowHang]],
  },
  'Barbell shrug': {
    period: 2.6,
    gear: 'barbell',
    effort: [0.1, 0.42],
    still: 0.46,
    keys: [[0, shrugDown], [0.1, shrugDown], [0.38, shrugUp, 'back'], [0.56, shrugHold], [0.9, shrugDown], [1, shrugDown]],
  },
  'Upright row': {
    period: 3.0,
    gear: 'barbell',
    effort: [0.12, 0.46],
    still: 0.48,
    keys: [[0, urDown], [0.12, urLoad], [0.46, urTop, 'back'], [0.56, urHold], [0.92, urDown], [1, urDown]],
  },
  'Power clean': {
    period: 3.4,
    gear: 'barbell',
    effort: [0.1, 0.4],
    still: 0.47,
    keys: [
      [0, pcFloor], [0.1, pcSlack], [0.21, pcKnee, 'in'], [0.29, pcExtend, 'in'], [0.37, pcCatch, 'out'],
      [0.5, pcStand, 'back'], [0.62, pcStand], [0.72, pcHang, 'in'], [0.8, pcKnee], [0.9, pcFloor, 'out'], [1, pcFloor],
    ],
  },
  'Barbell lunge': {
    period: 3.4,
    gear: 'barbell',
    view: -1,
    effort: [0.55, 0.84],
    still: 0.5,
    keys: [[0, blTop], [0.09, blBrace], [0.46, blBottom], [0.55, blSink], [0.84, blTop, 'back'], [1, blTop]],
  },
  'Walking lunge': {
    period: 5.6,
    gear: 'dumbbell',
    effort: [0.27, 0.4],
    still: 0.26,
    keys: [
      [0, wlStand], [0.05, wlNearAir, 'in'], [0.1, wlNearPlant, 'out'], [0.24, wlNearLow], [0.28, wlNearSink],
      [0.36, wlNearPlant, 'in'], [0.41, wlNearAir], [0.46, wlStand, 'out'],
      [0.5, wlStand], [0.55, wlFarAir, 'in'], [0.6, wlFarPlant, 'out'], [0.74, wlFarLow], [0.78, wlFarSink],
      [0.86, wlFarPlant, 'in'], [0.91, wlFarAir], [0.96, wlStand, 'out'], [1, wlStand],
    ],
  },
  'Hammer curl': {
    period: 3.0,
    gear: 'none',
    props: [{ kind: 'standing.hammer' }],
    effort: [0.12, 0.46],
    still: 0.3,
    keys: [[0, hcDown], [0.12, hcLoad], [0.46, hcUp, 'back'], [0.56, hcSqueeze], [0.92, hcDown], [1, hcDown]],
  },
  'Lateral raise': {
    period: 3.0,
    gear: 'dumbbell',
    effort: [0.12, 0.46],
    still: 0.5,
    keys: [[0, lrDown], [0.12, lrLoad], [0.46, lrTop, 'out'], [0.58, lrHold], [0.92, lrDown], [1, lrDown]],
  },
  'Calf raise': {
    period: 2.6,
    gear: 'none',
    props: [{ kind: 'standing.step', height: STEP }],
    effort: [0.14, 0.44],
    still: 0.48,
    keys: [[0, crLow], [0.14, crLow], [0.44, crTop, 'back'], [0.58, crHold], [0.9, crLow], [1, crLow]],
  },
};
