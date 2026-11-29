/**
 * Moves for the "cable" batch of exercises. Keyed by the exact built-in name (see src/logic/exerciseInfo.ts).
 * See src/logic/cat/rig.ts for what the pose numbers mean, and core.ts for worked examples.
 *
 * Every move here pulls on a cable machine, drawn by the props in src/ui/cat/props/cable.tsx.
 */
import { ANCHOR, LIMBS, rad, solve, type ArmSpec, type Move, type PropSpec } from '../rig';

const ik = (frame: ArmSpec['frame'], tx: number, ty: number, bend: number, more: Partial<ArmSpec> = {}) =>
  ({ mode: 'ik', frame, tx, ty, bend, ...more }) as const;
const fk = (ua: number, fa: number) => ({ mode: 'fk', ua, fa }) as const;

type Tower = {
  /** Column centre and top. */
  x: number;
  top: number;
  /** The pulley the cable runs from. */
  px: number;
  py: number;
  handle: 'rope' | 'bar' | 'wide' | 'vee';
  /** 1 draws the cable behind the cat. */
  behind?: 1;
};

/**
 * Adds the cable machine to a move. It measures the shortest the cable gets over the loop, so the
 * weight stack sits on the floor at that moment and rises as the cat pulls the cable out.
 */
function cabled(move: Move, tower: Tower, extra: readonly PropSpec[] = []): Move {
  let rest = Infinity;
  for (let i = 0; i <= 48; i++) {
    const { paw, farPaw } = solve(move, i / 48);
    rest = Math.min(rest, Math.hypot((paw.x + farPaw.x) / 2 - tower.px, (paw.y + farPaw.y) / 2 - tower.py));
  }
  return {
    ...move,
    props: [
      ...extra,
      { kind: 'cable.tower', ...tower, rest },
      ...(tower.behind ? [{ kind: 'cable.behind', px: tower.px, py: tower.py }] : []),
    ],
  };
}

// ---------- Cable crunch: kneeling, rope by the head, curl down ----------
const KNEE = { x: 132, y: 356 };
/** A kneeling pose: the knee stays on the mat and the hip swings over it. */
const kneel = (thigh: number) => ({
  base: 'hip' as const,
  hipX: KNEE.x - ANCHOR.x + Math.sin(rad(thigh)) * LIMBS.thigh,
  hipY: KNEE.y - ANCHOR.y - Math.cos(rad(thigh)) * LIMBS.thigh,
  leg: { mode: 'fk' as const, thigh, shin: 90, foot: 180 },
});
const crunchArm = ik('torso', 43, -99, 1, { len: 0.85 });
const crunchTop = { ...kneel(8), torso: 10, head: 0, arm: crunchArm };
const crunchBrace = { ...kneel(8), torso: 7, head: -3, arm: crunchArm };
const crunchDown = { ...kneel(-4), torso: 68, head: 44, arm: crunchArm };
const crunchSqueeze = { ...kneel(-5), torso: 72, head: 48, arm: crunchArm };

// ---------- Triceps pushdown: elbows pinned, forearms push down ----------
const pushStance = { ankleX: -30, shin: 8, thigh: -8, farLeg: { ax: -52 } };
const pushTop = { ...pushStance, torso: 7, head: 2, arm: fk(14, 112) };
const pushLoad = { ...pushStance, torso: 6, head: 0, arm: fk(15, 118) };
const pushDown = { ...pushStance, torso: 9, head: 5, arm: fk(10, 12) };
const pushLock = { ...pushStance, torso: 9, head: 6, arm: fk(9, 6) };

// ---------- Cable triceps extension: overhead, facing away from the pulley ----------
const extStance = { ankleX: 34, shin: 12, thigh: -6, farLeg: { ax: -18, ay: -4 } };
const extBent = { ...extStance, torso: 28, head: 22, headX: 9, headY: 8, shrug: 6, arm: fk(180, 292) };
const extLoad = { ...extStance, torso: 27, head: 21, headX: 9, headY: 8, shrug: 6, arm: fk(181, 298) };
const extOut = { ...extStance, torso: 30, head: 24, headX: 10, headY: 9, shrug: 8, arm: fk(174, 172) };
const extLock = { ...extStance, torso: 30, head: 24, headX: 10, headY: 9, shrug: 8, arm: fk(173, 167) };

// ---------- Face pull: rope to the face, elbows high and wide ----------
const faceStance = { ankleX: -48, farLeg: { ax: -74 } };
// At the end the elbows point out to the sides (at the viewer), so the upper arm is drawn short.
const faceOut = { ...faceStance, torso: 3, head: 0, arm: ik('shoulder', 94, -22, -1) };
const faceLoad = { ...faceStance, torso: 5, head: 1, arm: ik('shoulder', 97, -22, -1) };
const faceIn = { ...faceStance, torso: -5, head: -4, arm: ik('shoulder', 38, -19, -1, { len: 0.88, lenUpper: 0.4 }) };
const faceSqueeze = { ...faceStance, torso: -6, head: -5, shrug: 2, arm: ik('shoulder', 35, -21, -1, { len: 0.86, lenUpper: 0.36 }) };

// ---------- Lat pulldown: seated under a thigh pad, wide bar to the chest ----------
const seated = { base: 'hip' as const, hipX: -30, hipY: -50, leg: { mode: 'ik' as const, ax: 22, ay: 0, bend: -1 } };
const pullHang = { ...seated, torso: -2, head: 4, headX: 10, headY: 8, shrug: 10, arm: ik('shoulder', -4, -114, -1) };
const pullLoad = { ...seated, torso: -3, head: 3, headX: 10, headY: 8, shrug: 6, arm: ik('shoulder', -4, -108, -1) };
const pullChest = { ...seated, torso: -15, head: -17, headX: -4, headY: 0, shrug: -2, arm: ik('shoulder', 46, 9, -1, { lenUpper: 0.62 }) };
const pullSqueeze = { ...seated, torso: -16, head: -19, headX: -4, headY: 0, shrug: -3, arm: ik('shoulder', 46, 12, -1, { lenUpper: 0.6 }) };

// ---------- Seated cable row: feet on the plate, handle to the belly ----------
const rowSeat = { base: 'hip' as const, hipX: -72, hipY: -44, leg: { mode: 'ik' as const, ax: 16, ay: -26, bend: -1, foot: -72 } };
const rowReach = { ...rowSeat, torso: 14, head: 8, arm: ik('world', 46, -80, 1) };
const rowLoad = { ...rowSeat, torso: 17, head: 10, arm: ik('world', 50, -80, 1) };
const rowBelly = { ...rowSeat, torso: -7, head: -4, arm: ik('world', -42, -84, 1) };
const rowSqueeze = { ...rowSeat, torso: -8, head: -5, shrug: -2, arm: ik('world', -46, -84, 1) };

export const cableMoves: Record<string, Move> = {
  'Cable crunch': cabled(
    {
      period: 3.2,
      gear: 'none',
      effort: [0.1, 0.46],
      still: 0.5,
      keys: [[0, crunchTop], [0.1, crunchBrace], [0.44, crunchDown, 'out'], [0.56, crunchSqueeze], [0.92, crunchTop], [1, crunchTop]],
    },
    { x: 350, top: 0, px: 282, py: 8, handle: 'rope', behind: 1 },
    [{ kind: 'cable.mat', x: 120, w: 130 }],
  ),
  'Cable triceps extension': cabled(
    {
      period: 3.0,
      gear: 'none',
      effort: [0.12, 0.46],
      still: 0.5,
      keys: [[0, extBent], [0.12, extLoad], [0.46, extOut, 'back'], [0.58, extLock], [0.92, extBent], [1, extBent]],
    },
    { x: 48, top: 110, px: 92, py: 210, handle: 'rope', behind: 1 },
  ),
  'Triceps pushdown': cabled(
    {
      period: 2.8,
      gear: 'none',
      effort: [0.12, 0.46],
      still: 0.5,
      keys: [[0, pushTop], [0.12, pushLoad], [0.46, pushDown, 'back'], [0.58, pushLock], [0.92, pushTop], [1, pushTop]],
    },
    { x: 345, top: 0, px: 274, py: 8, handle: 'bar' },
  ),
  'Face pull': cabled(
    {
      period: 3.0,
      gear: 'none',
      effort: [0.12, 0.46],
      still: 0.5,
      keys: [[0, faceOut], [0.12, faceLoad], [0.46, faceIn, 'back'], [0.6, faceSqueeze], [0.92, faceOut], [1, faceOut]],
    },
    { x: 345, top: 96, px: 304, py: 140, handle: 'rope' },
  ),
  'Lat pulldown': cabled(
    {
      period: 3.4,
      gear: 'none',
      effort: [0.12, 0.46],
      still: 0.5,
      keys: [[0, pullHang], [0.12, pullLoad], [0.46, pullChest, 'back'], [0.58, pullSqueeze], [0.92, pullHang], [1, pullHang]],
    },
    { x: 345, top: -8, px: 208, py: 0, handle: 'wide' },
    [{ kind: 'cable.seat', x: 150, y: 334, w: 66, rx: 196, ry: 292 }],
  ),
  'Seated cable row': cabled(
    {
      period: 3.2,
      gear: 'none',
      effort: [0.12, 0.46],
      still: 0.5,
      keys: [[0, rowReach], [0.12, rowLoad], [0.46, rowBelly, 'back'], [0.58, rowSqueeze], [0.92, rowReach], [1, rowReach]],
    },
    { x: 348, top: 200, px: 306, py: 284, handle: 'vee' },
    [
      { kind: 'cable.seat', x: 112, y: 340, w: 84 },
      { kind: 'cable.plate', x: 226, y: 322, tilt: 14, h: 60 },
    ],
  ),
};
