/**
 * The cat coach skeleton. A pose is a handful of numbers (joint angles, a few target points), and
 * solve() turns a pose into joint positions on the stage. Pure maths: no drawing happens here.
 *
 * Stage: a 400 x 444 box, viewBox "0 -24 400 444". The floor line is at y = 377. ANCHOR is the near
 * ankle when the cat stands; every "world" point in a pose is measured from it.
 *
 * Angles are degrees. The cat faces right (+x). y grows downwards, like SVG.
 *  - "Up" angles (shin, thigh, leg.fk) give the direction from the lower joint to the upper joint,
 *    measured from straight up; positive leans forward (towards +x).
 *  - Arm fk angles (ua, fa) give the direction from the upper joint to the lower joint, measured
 *    from straight down; positive points forward.
 *  - torso turns the whole trunk at the hip: 0 upright, 90 lying face down with the head to the right,
 *    -90 lying face up with the head to the left.
 *  - head is the head's own turn, not added to the torso.
 */

export type Vec = { x: number; y: number };

export const ANCHOR: Vec = { x: 188, y: 362 };
export const FLOOR_Y = 377;
export const STAGE = { x: 0, y: -24, width: 400, height: 444 } as const;

/** A chibi build: short thick legs, long strong arms, and a big head. */
export const LIMBS = { shin: 46, thigh: 50, upper: 52, fore: 52 } as const;
export const SHOULDER_LOCAL: Vec = { x: 2, y: -80 };
export const NECK_LOCAL: Vec = { x: 8, y: -93 };
export const TAIL_LOCAL: Vec = { x: -25, y: -6 };
export const KNOT_LOCAL: Vec = { x: -34, y: -51 };
export const HEAD_SCALE = 1.22;
/** The far side of the body is drawn a little back and up, along the same slant as a bar. */
export const FAR: Vec = { x: -13, y: -3 };
/** The far hip sits just behind the near one. */
export const FAR_HIP: Vec = { x: -4, y: -2 };

export type ArmSpec = {
  /**
   * fk: ua and fa are given. ik: the paw goes to (tx, ty) and the elbow works itself out.
   * copy (far arm only): the far arm copies the near one, shifted back by FAR.
   */
  mode: 'fk' | 'ik' | 'copy';
  ua: number;
  fa: number;
  /** ik only. What (tx, ty) is measured from: the hip in the torso's own frame, the shoulder, or ANCHOR. */
  frame: 'torso' | 'shoulder' | 'world';
  tx: number;
  ty: number;
  /** ik only. 1 or -1: which side of the shoulder-to-paw line the elbow goes. */
  bend: number;
  /** Below 1 draws the whole arm shorter, for an arm that points towards or away from the viewer. */
  len: number;
  /** The same for the upper arm only. */
  lenUpper: number;
};

export type LegSpec = {
  /**
   * fk: thigh and shin "up" angles from the hip. ik: the ankle goes to (ax, ay) from ANCHOR.
   * same (far leg only): the far leg copies the near one, shifted by FAR_HIP.
   */
  mode: 'fk' | 'ik' | 'same';
  thigh: number;
  shin: number;
  ax: number;
  ay: number;
  /** ik only. -1 puts the knee forward, which is what a standing leg wants. */
  bend: number;
  /** The foot's own turn around the ankle. Negative points the toes down. */
  foot: number;
};

export type Pose = {
  /**
   * feet: the near ankle is planted at ANCHOR + (ankleX, ankleY) and shin/thigh stack the body on it.
   * hip: the hip is at ANCHOR + (hipX, hipY) and the near leg follows `leg`.
   */
  base: 'feet' | 'hip';
  shin: number;
  thigh: number;
  ankleX: number;
  ankleY: number;
  /** feet base: the near foot's turn. */
  foot: number;
  hipX: number;
  hipY: number;
  /** hip base: the near leg. */
  leg: LegSpec;
  farLeg: LegSpec;
  torso: number;
  head: number;
  headX: number;
  headY: number;
  /** Lifts the shoulder joint this many units towards the head. */
  shrug: number;
  arm: ArmSpec;
  farArm: ArmSpec;
};

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };
export type PoseInput = DeepPartial<Pose>;

/** How a move arrives at a key: slow-fast-slow, speeding up, slowing down, or going a touch past and settling. */
export type Ease = 'io' | 'in' | 'out' | 'back';
export type Key = readonly [time: number, pose: PoseInput, ease?: Ease];

export type Gear = 'barbell' | 'dumbbell' | 'none';

/** Equipment drawn around the cat (bench, cable stack, machine). See src/ui/cat/props. */
export type PropSpec = { readonly kind: string; readonly [key: string]: string | number | undefined };

export type Move = {
  /** Seconds for one rep. */
  period: number;
  /** What the paws hold. Cables, bars and machines are props instead. */
  gear: Gear;
  /** -1 looks at the cat from a little in front, so the near plate slides towards its back. */
  view?: 1 | -1;
  props?: readonly PropSpec[];
  /** The part of the loop (0 to 1) where the cat pushes hard: eyes squint, sweat, the burst brightens. */
  effort: readonly [number, number];
  /** The time (0 to 1) shown as a still picture when the phone asks for less motion. */
  still: number;
  /** Times from 0 to 1. The first and last keys should match, so the loop is seamless. */
  keys: readonly Key[];
};

const defaultArm: ArmSpec = { mode: 'fk', ua: 0, fa: 0, frame: 'shoulder', tx: 0, ty: 0, bend: 1, len: 1, lenUpper: 1 };
const defaultLeg: LegSpec = { mode: 'fk', thigh: 0, shin: 0, ax: 0, ay: 0, bend: -1, foot: 0 };
/** Where the far foot stands when the cat stands: half a step back. */
const plantedFarLeg: LegSpec = { ...defaultLeg, mode: 'ik', ax: -22, ay: -4 };

/** Fills in everything a pose leaves out, so any two poses of a move can be blended. */
export function fillPose(input: PoseInput, base: Pose['base']): Pose {
  return {
    base,
    shin: 0,
    thigh: 0,
    ankleX: 0,
    ankleY: 0,
    foot: 0,
    hipX: 0,
    hipY: -96,
    torso: 0,
    head: 0,
    headX: 0,
    headY: 0,
    shrug: 0,
    ...input,
    leg: { ...defaultLeg, ...input.leg },
    farLeg: { ...(base === 'feet' ? plantedFarLeg : { ...defaultLeg, mode: 'same' as const }), ...input.farLeg },
    arm: { ...defaultArm, ...input.arm },
    farArm: { ...defaultArm, mode: 'copy', ...input.farArm },
  };
}

const easings: Record<Ease, (u: number) => number> = {
  io: (u) => u * u * (3 - 2 * u),
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  // Goes about 4% past the target, then settles.
  back: (u) => 1 + 2 * Math.pow(u - 1, 3) + Math.pow(u - 1, 2),
};

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** 0 before a, 1 after b, a smooth ramp between. */
export const smooth = (a: number, b: number, v: number) => easings.io(clamp((v - a) / (b - a), 0, 1));
/** Wraps a loop time back into 0 to 1. */
export const wrap = (t: number) => ((t % 1) + 1) % 1;

function mix<T>(a: T, b: T, e: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * e) as T;
  if (a !== null && typeof a === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(a)) out[k] = mix((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], e);
    return out as T;
  }
  return a;
}

/** Filled poses are cached per move, so solving a frame does not rebuild them. */
const filled = new WeakMap<Move, readonly (readonly [number, Pose, Ease])[]>();
function filledKeys(move: Move) {
  let keys = filled.get(move);
  if (keys === undefined) {
    const base = move.keys[0]?.[1].base ?? 'feet';
    keys = move.keys.map(([t, pose, ease]) => [t, fillPose(pose, base), ease ?? 'io'] as const);
    filled.set(move, keys);
  }
  return keys;
}

/** The blended pose at loop time t (0 to 1). */
export function poseAt(move: Move, t: number): Pose {
  const keys = filledKeys(move);
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i];
    const [t1, p1, ease] = keys[i + 1];
    if (t >= t0 && t <= t1) return mix(p0, p1, t1 === t0 ? 0 : easings[ease]((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}

// ---------- small maths helpers ----------
export const rad = (d: number) => (d * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
export const add = (p: Vec, v: Vec): Vec => ({ x: p.x + v.x, y: p.y + v.y });
export const sub = (p: Vec, v: Vec): Vec => ({ x: p.x - v.x, y: p.y - v.y });
const up = (a: number, len: number): Vec => ({ x: Math.sin(rad(a)) * len, y: -Math.cos(rad(a)) * len });
const down = (a: number, len: number): Vec => ({ x: Math.sin(rad(a)) * len, y: Math.cos(rad(a)) * len });

/** A point given in a frame turned by angle a around origin. */
export function toWorld(local: Vec, origin: Vec, a: number): Vec {
  const c = Math.cos(rad(a));
  const s = Math.sin(rad(a));
  return { x: origin.x + local.x * c - local.y * s, y: origin.y + local.x * s + local.y * c };
}

/** Two-bone reach: where the middle joint goes so the end lands on the target (or as close as it can). */
export function reach(a: Vec, target: Vec, l1: number, l2: number, bend: number): { mid: Vec; end: Vec } {
  const d = Math.hypot(target.x - a.x, target.y - a.y);
  const dc = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const base = Math.atan2(target.y - a.y, target.x - a.x);
  const k = Math.acos(clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1));
  return {
    mid: { x: a.x + Math.cos(base + bend * k) * l1, y: a.y + Math.sin(base + bend * k) * l1 },
    end: { x: a.x + Math.cos(base) * dc, y: a.y + Math.sin(base) * dc },
  };
}

export type Skeleton = {
  pose: Pose;
  hip: Vec;
  knee: Vec;
  ankle: Vec;
  foot: number;
  farHip: Vec;
  farKnee: Vec;
  farAnkle: Vec;
  farFoot: number;
  shoulder: Vec;
  neck: Vec;
  head: Vec;
  elbow: Vec;
  paw: Vec;
  farShoulder: Vec;
  farElbow: Vec;
  farPaw: Vec;
  /** Arm lengths after foreshortening. */
  arm: { l1: number; l2: number };
  farArm: { l1: number; l2: number };
  knot: Vec;
  tail: Vec;
};

function solveLeg(hip: Vec, spec: LegSpec): { knee: Vec; ankle: Vec } {
  if (spec.mode === 'ik') {
    const r = reach(hip, add(ANCHOR, { x: spec.ax, y: spec.ay }), LIMBS.thigh, LIMBS.shin, spec.bend);
    return { knee: r.mid, ankle: r.end };
  }
  const knee = sub(hip, up(spec.thigh, LIMBS.thigh));
  return { knee, ankle: sub(knee, up(spec.shin, LIMBS.shin)) };
}

function solveArm(spec: ArmSpec, shoulder: Vec, hip: Vec, torso: number, shift: Vec) {
  const l1 = LIMBS.upper * spec.len * spec.lenUpper;
  const l2 = LIMBS.fore * spec.len;
  if (spec.mode === 'ik') {
    const target =
      spec.frame === 'torso'
        ? add(toWorld({ x: spec.tx, y: spec.ty }, hip, torso), shift)
        : spec.frame === 'world'
          ? add(ANCHOR, { x: spec.tx, y: spec.ty })
          : add(shoulder, { x: spec.tx, y: spec.ty });
    const r = reach(shoulder, target, l1, l2, spec.bend);
    return { elbow: r.mid, paw: r.end, l1, l2 };
  }
  const elbow = add(shoulder, down(spec.ua, l1));
  return { elbow, paw: add(elbow, down(spec.fa, l2)), l1, l2 };
}

/** Where every joint is at loop time t. */
export function solve(move: Move, t: number): Skeleton {
  const p = poseAt(move, t);
  let hip: Vec, knee: Vec, ankle: Vec, foot: number;
  if (p.base === 'feet') {
    ankle = add(ANCHOR, { x: p.ankleX, y: p.ankleY });
    knee = add(ankle, up(p.shin, LIMBS.shin));
    hip = add(knee, up(p.thigh, LIMBS.thigh));
    foot = p.foot;
  } else {
    hip = add(ANCHOR, { x: p.hipX, y: p.hipY });
    ({ knee, ankle } = solveLeg(hip, p.leg));
    foot = p.leg.foot;
  }

  const farHip = add(hip, FAR_HIP);
  let farKnee: Vec, farAnkle: Vec;
  if (p.farLeg.mode === 'same') {
    farKnee = add(knee, FAR_HIP);
    farAnkle = add(ankle, FAR_HIP);
  } else {
    ({ knee: farKnee, ankle: farAnkle } = solveLeg(farHip, p.farLeg));
  }
  const farFoot = p.farLeg.mode === 'same' ? foot : p.farLeg.foot;

  const shoulder = toWorld({ x: SHOULDER_LOCAL.x, y: SHOULDER_LOCAL.y - p.shrug }, hip, p.torso);
  const neck = toWorld(NECK_LOCAL, hip, p.torso);
  const head = { x: neck.x + p.headX, y: neck.y + p.headY };

  const near = solveArm(p.arm, shoulder, hip, p.torso, { x: 0, y: 0 });
  const view = move.view ?? 1;
  const shift = { x: FAR.x * view, y: FAR.y };
  const farShoulder = add(shoulder, shift);
  const far =
    p.farArm.mode === 'copy'
      ? { elbow: add(near.elbow, shift), paw: add(near.paw, shift), l1: near.l1, l2: near.l2 }
      : solveArm(p.farArm, farShoulder, hip, p.torso, shift);

  return {
    pose: p,
    hip,
    knee,
    ankle,
    foot,
    farHip,
    farKnee,
    farAnkle,
    farFoot,
    shoulder,
    neck,
    head,
    elbow: near.elbow,
    paw: near.paw,
    farShoulder,
    farElbow: far.elbow,
    farPaw: far.paw,
    arm: { l1: near.l1, l2: near.l2 },
    farArm: { l1: far.l1, l2: far.l2 },
    knot: toWorld({ x: KNOT_LOCAL.x * HEAD_SCALE, y: KNOT_LOCAL.y * HEAD_SCALE }, head, p.head),
    tail: toWorld(TAIL_LOCAL, hip, p.torso),
  };
}
