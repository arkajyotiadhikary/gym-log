/**
 * Props for the "bench" batch of exercises. Each entry draws one prop kind, named by PropSpec.kind.
 * Coordinates are stage units (see src/logic/cat/rig.ts). Use the colours you are given, so dark
 * mode works. Everything is a flat shape with an ink outline, to match the flyer look.
 *
 *  bench.flat     { x, y, w, pads? }          a flat bench; (x, y) is the top left corner of the pad
 *  bench.incline  { x, y, tilt, len, pads? }  an incline bench; (x, y) is the cat's hip, tilt its torso angle
 *  bench.dumbbell { along? }                  one dumbbell at the near paw (along: 1 holds it by one end, in both paws)
 *
 * pads: 'mid' draws the pads over the cat's body, so a lying cat sinks into them a little.
 */
import { G, Line, Rect } from 'react-native-svg';

import { FLOOR_Y, toWorld, type Vec } from '@/logic/cat/rig';

import { DumbbellBack, DumbbellFront } from '../CatCoach';
import type { CatColors } from '../colors';
import type { PropComponent, PropLayer } from './types';

const num = (v: string | number | undefined, fallback: number) => (typeof v === 'number' ? v : fallback);
const PAD_THICK = 15;
const BASE_Y = FLOOR_Y - 6;

/** A steel tube of the bench frame: an ink line with a grey line inside. */
function Tube(props: { from: Vec; to: Vec; c: CatColors }) {
  const { from, to, c } = props;
  return (
    <>
      <Line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={c.ink} strokeWidth={13} strokeLinecap="round" />
      <Line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={c.frame} strokeWidth={6} strokeLinecap="round" />
    </>
  );
}

function Pad(props: { x: number; y: number; w: number; h: number; c: CatColors }) {
  const { c } = props;
  return (
    <>
      <Rect x={props.x} y={props.y} width={props.w} height={props.h} rx={6} fill={c.pad} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
      <Line x1={props.x + 8} y1={props.y + 4.5} x2={props.x + props.w - 8} y2={props.y + 4.5} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
    </>
  );
}

const padLayer = (pads: string | number | undefined): PropLayer => (pads === 'mid' ? 'mid' : 'back');

const Flat: PropComponent = ({ spec, layer, colors: c }) => {
  const x = num(spec.x, 60);
  const y = num(spec.y, 325);
  const w = num(spec.w, 200);
  const pads = padLayer(spec.pads);
  if (layer !== 'back' && layer !== pads) return null;
  const legA = x + w * 0.17;
  const legB = x + w * 0.83;
  return (
    <>
      {layer === 'back' ? (
        <>
          <Tube from={{ x: legA, y: y + 8 }} to={{ x: legA, y: BASE_Y }} c={c} />
          <Tube from={{ x: legB, y: y + 8 }} to={{ x: legB, y: BASE_Y }} c={c} />
          <Tube from={{ x: legA - 12, y: BASE_Y }} to={{ x: legA + 12, y: BASE_Y }} c={c} />
          <Tube from={{ x: legB - 12, y: BASE_Y }} to={{ x: legB + 12, y: BASE_Y }} c={c} />
        </>
      ) : null}
      {layer === pads ? <Pad x={x} y={y} w={w} h={PAD_THICK} c={c} /> : null}
    </>
  );
};

const Incline: PropComponent = ({ spec, layer, colors: c }) => {
  const hip = { x: num(spec.x, 230), y: num(spec.y, 320) };
  const tilt = num(spec.tilt, -55);
  const len = num(spec.len, 120);
  const pads = padLayer(spec.pads);
  if (layer !== 'back' && layer !== pads) return null;
  // The back pad sits behind the cat's back: 35 units behind the hip-to-shoulder line.
  const back = (along: number): Vec => toWorld({ x: -35 - PAD_THICK + 3, y: -along }, hip, tilt);
  const seatY = hip.y + 31;
  return (
    <>
      {layer === 'back' ? (
        <>
          <Tube from={back(len * 0.72)} to={{ x: back(len * 0.72).x + 6, y: BASE_Y }} c={c} />
          <Tube from={{ x: hip.x + 14, y: seatY + 8 }} to={{ x: hip.x + 14, y: BASE_Y }} c={c} />
          <Tube from={{ x: back(len * 0.72).x - 10, y: BASE_Y }} to={{ x: hip.x + 34, y: BASE_Y }} c={c} />
        </>
      ) : null}
      {layer === pads ? (
        <>
          <G transform={`translate(${hip.x} ${hip.y}) rotate(${tilt})`}>
            <Pad x={-35 - PAD_THICK} y={-len} w={PAD_THICK} h={len + 4} c={c} />
          </G>
          <Pad x={hip.x - 30} y={seatY} w={74} h={PAD_THICK - 2} c={c} />
        </>
      ) : null}
    </>
  );
};

const Dumbbell: PropComponent = ({ spec, frame, layer, colors: c }) => {
  if (layer === 'back') return null;
  const { paw, farPaw, elbow } = frame.skeleton;
  if (spec.along !== 1) {
    return <G transform={`translate(${paw.x} ${paw.y})`}>{layer === 'mid' ? <DumbbellBack c={c} /> : <DumbbellFront c={c} />}</G>;
  }
  // Held by one end in both paws: the handle runs back along the forearms.
  const mid = { x: (paw.x + farPaw.x) / 2, y: (paw.y + farPaw.y) / 2 };
  const turn = (Math.atan2(paw.y - elbow.y, paw.x - elbow.x) * 180) / Math.PI;
  const head = (x: number) => (
    <>
      <Rect x={x - 7} y={-23} width={14} height={46} rx={5} fill={c.plate} stroke={c.ink} strokeWidth={5} strokeLinejoin="round" />
      <Line x1={x} y1={-15} x2={x} y2={15} stroke={c.yellow} strokeWidth={2} strokeLinecap="round" />
    </>
  );
  return (
    <G transform={`translate(${mid.x} ${mid.y}) rotate(${turn})`}>
      {layer === 'mid' ? (
        <>
          <Line x1={-34} y1={0} x2={14} y2={0} stroke={c.ink} strokeWidth={9} strokeLinecap="round" />
          <Line x1={-34} y1={0} x2={14} y2={0} stroke={c.steel} strokeWidth={3.4} strokeLinecap="round" />
          {head(-36)}
        </>
      ) : (
        head(17)
      )}
    </G>
  );
};

export const benchProps: Record<string, PropComponent> = {
  'bench.flat': Flat,
  'bench.incline': Incline,
  'bench.dumbbell': Dumbbell,
};
