/** The first moves, polished in docs/2026-11-29-cat-coach/cat-prototype.html. */
import type { ArmSpec, Move } from '../rig';

const ik = (frame: ArmSpec['frame'], tx: number, ty: number, bend: number, more: Partial<ArmSpec> = {}) =>
  ({ mode: 'ik', frame, tx, ty, bend, ...more }) as const;
const fk = (ua: number, fa: number) => ({ mode: 'fk', ua, fa }) as const;

const squatArm = ik('torso', -13, -91, -1, { len: 0.72 });
const squatTop = { shin: 5, thigh: 3, torso: 8, head: 2, arm: squatArm };
const squatBrace = { shin: 4, thigh: 3, torso: 5, head: -3, arm: squatArm }; // big breath, chest up
const squatBottom = { shin: 26, thigh: -96, torso: 33, head: 9, arm: squatArm };
const squatSink = { shin: 28, thigh: -101, torso: 36, head: 12, arm: squatArm }; // tiny bounce before the drive

const ohpRack = { torso: 2, arm: ik('shoulder', 24, -6, 1) };
const ohpLoad = { torso: 0, head: -4, arm: ik('shoulder', 24, -2, 1) }; // brace, bar sinks a hair
const ohpPass = { torso: -4, head: -13, headX: -9, arm: ik('shoulder', 49, -50, 1) }; // chin back, bar passes the nose
const ohpTop = { torso: -1, head: 4, headX: 8, headY: 9, shrug: 8, arm: ik('shoulder', -3, -114, 1) }; // head through

const dlFloor = { shin: 12, thigh: -50, torso: 48, head: 30, arm: ik('world', 23, -30, 1) };
const dlSlack = { shin: 12, thigh: -53, torso: 45, head: 25, arm: ik('world', 23, -30, 1) }; // hips set, chest up
const dlKnee = { shin: 4, thigh: -30, torso: 40, head: 20, arm: ik('world', 23, -54, 1) };
const dlLock = { shin: 0, thigh: 1, torso: -4, head: -2, arm: ik('world', 20, -79, 1) }; // hips through
const dlTop = { shin: 0, thigh: 0, torso: -1, head: 0, arm: ik('world', 20, -78, 1) };

// At the bottom of the press the elbow points out to the side, so the upper arm is drawn short.
const dbpLow = { torso: 2, arm: ik('shoulder', -8, -30, 1, { lenUpper: 0.45 }) };
const dbpLoad = { torso: 1, head: -2, arm: ik('shoulder', -8, -26, 1, { lenUpper: 0.45 }) };
const dbpTop = { torso: 0, head: 3, headX: 7, headY: 7, shrug: 7, arm: ik('shoulder', -4, -112, 1) };

const dbCurl = {
  down: { torso: 3, arm: fk(6, 20) },
  load: { torso: 5, head: 2, arm: fk(3, 9) }, // arm goes long first
  up: { torso: 1, head: -3, arm: fk(12, 146) },
  squeeze: { torso: 1, head: -2, arm: fk(13, 151) },
};
const bbCurl = {
  down: { torso: 3, arm: fk(8, 22) },
  load: { torso: 5, head: 2, arm: fk(5, 12) },
  up: { torso: 1, head: -3, arm: fk(13, 146) },
  squeeze: { torso: 1, head: -2, arm: fk(14, 151) },
};

export const coreMoves: Record<string, Move> = {
  Squat: {
    period: 3.6,
    gear: 'barbell',
    view: -1,
    effort: [0.55, 0.84],
    still: 0.5,
    keys: [[0, squatTop], [0.09, squatBrace], [0.46, squatBottom], [0.55, squatSink], [0.84, squatTop, 'back'], [1, squatTop]],
  },
  'Overhead press': {
    period: 3.4,
    gear: 'barbell',
    effort: [0.12, 0.5],
    still: 0.5,
    keys: [
      [0, ohpRack], [0.12, ohpLoad], [0.3, ohpPass, 'in'], [0.5, ohpTop, 'back'], [0.62, ohpTop],
      [0.8, ohpPass, 'in'], [0.93, ohpRack, 'out'], [1, ohpRack],
    ],
  },
  Deadlift: {
    period: 3.8,
    gear: 'barbell',
    effort: [0.12, 0.46],
    still: 0.3,
    keys: [
      [0, dlFloor], [0.12, dlSlack], [0.28, dlKnee, 'in'], [0.46, dlLock, 'out'], [0.54, dlTop], [0.6, dlTop],
      [0.76, dlKnee, 'in'], [0.9, dlFloor, 'out'], [1, dlFloor],
    ],
  },
  'Dumbbell shoulder press': {
    period: 3.2,
    gear: 'dumbbell',
    effort: [0.1, 0.44],
    still: 0.46,
    keys: [[0, dbpLow], [0.1, dbpLoad], [0.44, dbpTop, 'back'], [0.58, dbpTop], [0.92, dbpLow], [1, dbpLow]],
  },
  'Bicep curl': {
    period: 3.0,
    gear: 'dumbbell',
    effort: [0.12, 0.46],
    still: 0.46,
    keys: [[0, dbCurl.down], [0.12, dbCurl.load], [0.46, dbCurl.up, 'back'], [0.56, dbCurl.squeeze], [0.92, dbCurl.down], [1, dbCurl.down]],
  },
  'Barbell curl': {
    period: 3.0,
    gear: 'barbell',
    effort: [0.12, 0.46],
    still: 0.46,
    keys: [[0, bbCurl.down], [0.12, bbCurl.load], [0.46, bbCurl.up, 'back'], [0.56, bbCurl.squeeze], [0.92, bbCurl.down], [1, bbCurl.down]],
  },
};

/** For exercises with no animation: the cat stands and breathes. */
export const neutralMove: Move = {
  period: 4,
  gear: 'none',
  effort: [2, 2],
  still: 0,
  keys: [
    [0, { torso: 2, arm: fk(4, 10) }],
    [0.5, { torso: 0, head: -2, shrug: 2, arm: fk(5, 11) }],
    [1, { torso: 2, arm: fk(4, 10) }],
  ],
};
