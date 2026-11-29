/**
 * Everything the cat drawing needs for one moment of a move: a transform for each body part, the
 * tail and ribbon curves, where the gear sits, and how the face reacts. Pure maths, so the drawing
 * code stays dumb and this part can be tested.
 */
import {
  add,
  clamp,
  deg,
  HEAD_SCALE,
  solve,
  smooth,
  sub,
  wrap,
  type Move,
  type Skeleton,
  type Vec,
} from './rig';

/** A body part drawn pointing down its own frame, from joint p to joint q. */
const limb = (p: Vec, q: Vec) => `translate(${r(p.x)} ${r(p.y)}) rotate(${r(deg(Math.atan2(-(q.x - p.x), q.y - p.y)))})`;
const r = (v: number) => Math.round(v * 100) / 100;
const at = (p: Vec, angle = 0) => `translate(${r(p.x)} ${r(p.y)})${angle ? ` rotate(${r(angle)})` : ''}`;

/** Half the bar, from the paw to a plate, as it looks on screen. */
const BAR_HALF: Vec = { x: 62, y: 10 };

export type CatFrame = {
  skeleton: Skeleton;
  seg: {
    torso: string;
    thigh: string;
    shin: string;
    foot: string;
    farThigh: string;
    farShin: string;
    farFoot: string;
    head: string;
    upper: string;
    fore: string;
    paw: string;
    farUpper: string;
    farFore: string;
    farPaw: string;
  };
  /** Swells the biceps as the elbow bends. Applied inside the upper arm's frame. */
  flex: string;
  /** Turns for the back and front ear, inside the head's frame. */
  ears: { back: string; front: string };
  tail: { d: string; tip: Vec };
  ribbons: string;
  barbell: { near: Vec; far: Vec; nearEnd: Vec; farEnd: Vec; grip: Vec } | null;
  dumbbells: { near: Vec; far: Vec } | null;
  /** 0 to 1: how hard the cat is pushing right now. */
  push: number;
  face: 'open' | 'squint' | 'blink';
  sweat: Vec | null;
  shadowX: number;
};

const EAR_PIVOT = { back: '-13 -58', front: '14 -62' };

/**
 * One moment of a move. still: a calm, frozen picture (no sway, no squint), for "reduce motion".
 */
export function catFrame(move: Move, t: number, still = false): CatFrame {
  const sk = solve(move, t);
  const { pose: p, hip, knee, ankle, shoulder, head, elbow, paw } = sk;
  // The same skeleton one beat and two beats ago. Loose bits (ears, ribbons, tail) follow these.
  const sk1 = still ? sk : solve(move, wrap(t - 0.03));
  const sk2 = still ? sk : solve(move, wrap(t - 0.07));
  const [e0, e1] = move.effort;
  const push = still ? 0 : smooth(e0 - 0.02, e0 + 0.03, t) * (1 - smooth(e1 - 0.01, e1 + 0.05, t));
  const pushing = !still && t >= e0 && t <= e1;
  const view = move.view ?? 1;

  // biceps swell as the elbow bends
  const a1 = Math.atan2(elbow.y - shoulder.y, elbow.x - shoulder.x);
  const a2 = Math.atan2(paw.y - elbow.y, paw.x - elbow.x);
  const bend = Math.abs(deg(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))));
  const flexAmount = smooth(20, 150, bend);

  // ears lag a beat behind the head: they fold back as it rises and perk up as it drops
  const hv = sub(sk1.head, sk2.head);
  const twitch = !still && t > 0.93 && t < 0.98 ? Math.max(0, Math.sin(((t - 0.93) / 0.05) * Math.PI)) * 9 : 0;
  const earA = clamp(hv.y * 1.4 - hv.x * 1.2 + (p.head - sk2.pose.head) * 0.8, -16, 16);

  // tail: the root is on the body, the middle and the tip follow late, plus a lazy sway
  const sway = still ? 0 : Math.sin(t * Math.PI * 4) * 6;
  const b = sk.tail;
  const lag1 = { x: (sk1.tail.x - b.x) * 1.2, y: (sk1.tail.y - b.y) * 1.2 };
  const lag2 = { x: (sk2.tail.x - b.x) * 1.5, y: (sk2.tail.y - b.y) * 1.5 };
  const tip = { x: b.x - 38 + lag2.x - sway * 0.4, y: b.y - 50 + lag2.y + sway };
  const tailD = `M ${r(b.x)} ${r(b.y)} C ${r(b.x - 34)} ${r(b.y + 14)} ${r(b.x - 58 + lag1.x)} ${r(b.y - 14 + lag1.y + sway * 0.5)} ${r(tip.x)} ${r(tip.y)}`;

  // headband ribbons trail behind the knot
  const k0 = sk.knot;
  const f = still ? 0 : Math.sin(t * Math.PI * 12) * 2;
  const tr1 = { x: (sk1.knot.x - k0.x) * 1.3, y: (sk1.knot.y - k0.y) * 1.3 };
  const tr2 = { x: (sk2.knot.x - k0.x) * 1.6, y: (sk2.knot.y - k0.y) * 1.6 };
  const strand = (dx: number, dy: number, s: number) =>
    `M ${r(k0.x)} ${r(k0.y)} Q ${r(k0.x + dx * 0.55 + tr1.x)} ${r(k0.y + dy * 0.2 - 3 + tr1.y + f * s)} ${r(k0.x + dx + tr2.x)} ${r(k0.y + dy + tr2.y - f * s)}`;

  let barbell: CatFrame['barbell'] = null;
  if (move.gear === 'barbell') {
    const half = { x: BAR_HALF.x * view, y: BAR_HALF.y };
    barbell = {
      grip: paw,
      near: add(paw, half),
      far: sub(paw, half),
      nearEnd: add(paw, { x: half.x * 1.3, y: half.y * 1.3 }),
      farEnd: sub(paw, { x: half.x * 1.3, y: half.y * 1.3 }),
    };
  }

  const blink = !still && !pushing && t > 0.955 && t < 0.985;
  const progress = (t - e0) / (e1 - e0);
  const squash = HEAD_SCALE;

  return {
    skeleton: sk,
    seg: {
      torso: at(hip, p.torso),
      thigh: limb(hip, knee),
      shin: limb(knee, ankle),
      foot: at(ankle, sk.foot),
      farThigh: limb(sk.farHip, sk.farKnee),
      farShin: limb(sk.farKnee, sk.farAnkle),
      farFoot: at(sk.farAnkle, sk.farFoot),
      // the head squashes a little while the cat strains
      head: `${at(head, p.head)} scale(${r(squash * (1 + 0.025 * push))} ${r(squash * (1 - 0.04 * push))})`,
      upper: `${limb(shoulder, elbow)} scale(1 ${r(p.arm.len * p.arm.lenUpper)})`,
      fore: `${limb(elbow, paw)} scale(1 ${r(p.arm.len)})`,
      paw: limb(paw, add(paw, sub(paw, elbow))),
      farUpper: `${limb(sk.farShoulder, sk.farElbow)} scale(1 ${r(sk.farArm.l1 / 52)})`,
      farFore: `${limb(sk.farElbow, sk.farPaw)} scale(1 ${r(sk.farArm.l2 / 52)})`,
      farPaw: limb(sk.farPaw, add(sk.farPaw, sub(sk.farPaw, sk.farElbow))),
    },
    flex: `translate(6 31) scale(${r(1 + 0.55 * flexAmount)} ${r(1 + 0.06 * flexAmount)}) translate(-6 -31)`,
    ears: {
      back: `rotate(${r(earA * 1.25)} ${EAR_PIVOT.back})`,
      front: `rotate(${r(earA + twitch)} ${EAR_PIVOT.front})`,
    },
    tail: { d: tailD, tip },
    ribbons: `${strand(-27, 3, 1)} ${strand(-21, 16, -1)}`,
    barbell,
    dumbbells: move.gear === 'dumbbell' ? { near: paw, far: sk.farPaw } : null,
    push,
    face: pushing ? 'squint' : blink ? 'blink' : 'open',
    sweat: pushing ? { x: progress * 2, y: progress * 9 } : null,
    shadowX: hip.x + 12,
  };
}
