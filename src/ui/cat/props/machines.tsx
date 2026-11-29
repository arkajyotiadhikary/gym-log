/**
 * Props for the "machines" batch of exercises. Each entry draws one prop kind, named by PropSpec.kind.
 * Coordinates are stage units (see src/logic/cat/rig.ts). Use the colours you are given, so dark
 * mode works. Outline everything with colors.ink, about 3 units wide, to match the flyer look.
 *
 * Each spec carries the stage points the move was built around (the hip, the bar, the block), so
 * the machine is drawn around the cat. Parts that move (rollers, the sled plate, the knee pad)
 * follow the joints in frame.skeleton.
 */
import { Circle, Ellipse, G, Line, Rect } from 'react-native-svg';

import { FLOOR_Y, rad, type PropSpec, type Vec } from '@/logic/cat/rig';

import type { CatColors } from '../colors';
import type { PropComponent } from './types';

const num = (spec: PropSpec, key: string, fallback = 0) => {
  const v = spec[key];
  return typeof v === 'number' ? v : fallback;
};
const pt = (x: number, y: number): Vec => ({ x, y });
const plus = (p: Vec, dx: number, dy: number): Vec => ({ x: p.x + dx, y: p.y + dy });
/** The unit direction from a to b. */
const unit = (a: Vec, b: Vec): Vec => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
};
/** Where the machine's base rail sits: just on the floor line. */
const BASE_Y = FLOOR_Y - 5;

/** A fat line with an ink edge: tubes, pads and rails are all this. */
function Tube(props: { a: Vec; b: Vec; w: number; fill: string; c: CatColors; cap?: 'round' | 'butt' | 'square' }) {
  const { a, b, w } = props;
  const cap = props.cap ?? 'round';
  return (
    <>
      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={props.c.ink} strokeWidth={w} strokeLinecap={cap} />
      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={props.fill} strokeWidth={w - 6} strokeLinecap={cap} />
    </>
  );
}
const Frame = (p: { a: Vec; b: Vec; c: CatColors; w?: number }) => <Tube a={p.a} b={p.b} w={p.w ?? 11} fill={p.c.frame} c={p.c} />;
const Steel = (p: { a: Vec; b: Vec; c: CatColors; w?: number }) => <Tube a={p.a} b={p.b} w={p.w ?? 10} fill={p.c.steel} c={p.c} />;
const Pad = (p: { a: Vec; b: Vec; c: CatColors; w?: number }) => <Tube a={p.a} b={p.b} w={p.w ?? 18} fill={p.c.pad} c={p.c} />;

/** A foam roller seen end-on. */
function Roller(props: { at: Vec; c: CatColors; r?: number }) {
  const r = props.r ?? 11;
  return (
    <>
      <Circle cx={props.at.x} cy={props.at.y} r={r} fill={props.c.pad} stroke={props.c.ink} strokeWidth={3} />
      <Circle cx={props.at.x} cy={props.at.y} r={2.6} fill={props.c.steel} stroke={props.c.ink} strokeWidth={1.5} />
    </>
  );
}

/** A small weight plate seen a little from the front, like the barbell's. */
function Plate(props: { at: Vec; c: CatColors; turn?: number; scale?: number }) {
  const { c } = props;
  return (
    <G transform={`translate(${props.at.x} ${props.at.y}) rotate(${props.turn ?? 0}) scale(${props.scale ?? 1})`}>
      <Ellipse cx={-4} rx={9} ry={24} fill={c.ink} />
      <Ellipse rx={9} ry={24} fill={c.plate} stroke={c.ink} strokeWidth={2.5} />
      <Ellipse rx={5.4} ry={16} fill="none" stroke={c.yellow} strokeWidth={2} />
      <Ellipse rx={1.8} ry={3.6} fill={c.steel} />
    </G>
  );
}

/** The front of the shin (or the back, with side -1) near the ankle: where a roller presses. */
function onShin(knee: Vec, ankle: Vec, side: 1 | -1, out: number, up: number): Vec {
  const d = unit(knee, ankle);
  return { x: ankle.x + d.y * side * out - d.x * up, y: ankle.y - d.x * side * out - d.y * up };
}

export const machinesProps: Record<string, PropComponent> = {
  /** A bar hung from the ceiling. It runs away from the viewer, so it is drawn on the barbell's slant. */
  'machines.pullupBar': ({ spec, layer, colors: c }) => {
    const p = pt(num(spec, 'x'), num(spec, 'y'));
    const far = plus(p, -72, -16.6);
    const near = plus(p, 66, 15.2);
    if (layer === 'back') {
      return (
        <>
          <Frame a={pt(far.x, -8)} b={far} c={c} w={10} />
          <Frame a={pt(near.x, -8)} b={near} c={c} w={10} />
          <Frame a={pt(far.x, -8)} b={pt(near.x, -8)} c={c} w={10} />
        </>
      );
    }
    if (layer === 'mid') return <Steel a={far} b={near} c={c} w={10} />;
    return null;
  },

  /** Parallel bars on one post. The far bar sits a little back and up. */
  'machines.dipBars': ({ spec, layer, colors: c }) => {
    const p = pt(num(spec, 'x'), num(spec, 'y'));
    const station = (o: Vec, foot: boolean) => (
      <>
        {foot ? <Frame a={pt(o.x + 34, BASE_Y)} b={pt(o.x + 96, BASE_Y)} c={c} /> : null}
        <Frame a={pt(o.x + 68, o.y + 4)} b={pt(o.x + 68, BASE_Y)} c={c} />
        <Steel a={pt(o.x - 50, o.y)} b={pt(o.x + 68, o.y)} c={c} />
      </>
    );
    if (layer === 'back') return station(plus(p, -13, -3), false);
    if (layer === 'mid') return station(p, true);
    return null;
  },

  /** A 45 degree back-extension bench: hip pad, ankle roller, foot plate. */
  'machines.hyper': ({ spec, layer, colors: c }) => {
    const hip = pt(num(spec, 'x'), num(spec, 'y'));
    const s = Math.SQRT1_2;
    // u runs up the legs (ankle to hip); n points out of the cat's front, down and to the right.
    const along = (o: Vec, u: number, n: number) => pt(o.x + s * u + s * n, o.y - s * u + s * n);
    const ankle = along(hip, -96, 0);
    const pad = along(hip, -30, 37);
    const plate = along(ankle, -17, 10);
    if (layer === 'back') {
      return (
        <>
          <Frame a={pt(ankle.x - 26, BASE_Y)} b={pt(hip.x + 62, BASE_Y)} c={c} />
          <Frame a={along(pad, -4, 8)} b={pt(pad.x + 20, BASE_Y)} c={c} />
          <Frame a={plate} b={pt(plate.x + 4, BASE_Y)} c={c} />
          <Steel a={along(plate, 0, -30)} b={along(plate, 0, 26)} c={c} w={11} />
          <Pad a={along(pad, -24, 0)} b={along(pad, 24, 0)} c={c} />
        </>
      );
    }
    if (layer === 'front') return <Roller at={along(ankle, 9, -27)} c={c} />;
    return null;
  },

  /** A flat leg-curl bench. The lever turns at the knee and its roller rides on the back of the ankle. */
  'machines.curlBench': ({ spec, frame, layer, colors: c }) => {
    const hip = pt(num(spec, 'x'), num(spec, 'y'));
    const handle = pt(num(spec, 'hx'), num(spec, 'hy'));
    const { knee, ankle } = frame.skeleton;
    const top = hip.y + 37;
    const roller = onShin(knee, ankle, -1, 25, 4);
    const pivot = pt(hip.x - 50, top + 4);
    if (layer === 'back') {
      return (
        <>
          <Frame a={pt(hip.x - 40, BASE_Y)} b={pt(hip.x + 96, BASE_Y)} c={c} />
          <Frame a={pt(hip.x - 22, top)} b={pt(hip.x - 22, BASE_Y)} c={c} />
          <Frame a={pt(hip.x + 78, top)} b={pt(hip.x + 78, BASE_Y)} c={c} />
          <Steel a={pt(hip.x + 78, handle.y)} b={handle} c={c} w={9} />
          <Steel a={pivot} b={roller} c={c} w={9} />
          <Pad a={pt(hip.x - 42, top)} b={pt(hip.x + 92, top)} c={c} />
          <Circle cx={pivot.x} cy={pivot.y} r={6} fill={c.yellow} stroke={c.ink} strokeWidth={3} />
        </>
      );
    }
    if (layer === 'front') return <Roller at={roller} c={c} />;
    return null;
  },

  /** A leg-extension seat. The lever turns at the knee and its roller rides on the front of the ankle. */
  'machines.extSeat': ({ spec, frame, layer, colors: c }) => {
    const hip = pt(num(spec, 'x'), num(spec, 'y'));
    const handle = pt(num(spec, 'hx'), num(spec, 'hy'));
    const { knee, ankle } = frame.skeleton;
    const seat = hip.y + 37;
    const roller = onShin(knee, ankle, 1, 25, 6);
    const pivot = pt(knee.x - 4, seat + 4);
    if (layer === 'back') {
      return (
        <>
          <Frame a={pt(hip.x - 52, BASE_Y)} b={pt(hip.x + 50, BASE_Y)} c={c} />
          <Frame a={pt(hip.x + 4, seat)} b={pt(hip.x + 4, BASE_Y)} c={c} />
          <Steel a={pivot} b={roller} c={c} w={9} />
          <Pad a={pt(hip.x - 50, hip.y - 92)} b={pt(hip.x - 36, hip.y + 14)} c={c} />
          <Pad a={pt(hip.x - 34, seat)} b={pt(hip.x + 42, seat)} c={c} />
          <Circle cx={pivot.x} cy={pivot.y} r={6} fill={c.yellow} stroke={c.ink} strokeWidth={3} />
        </>
      );
    }
    if (layer === 'mid') return <Steel a={pt(handle.x, seat - 4)} b={handle} c={c} w={9} />;
    if (layer === 'front') return <Roller at={roller} c={c} />;
    return null;
  },

  /** A 45 degree leg press: the foot plate rides up and down a sloped rail with the feet. */
  'machines.sled': ({ spec, frame, layer, colors: c }) => {
    if (layer !== 'back') return null;
    const hip = pt(num(spec, 'x'), num(spec, 'y'));
    const s = Math.SQRT1_2;
    const { ankle } = frame.skeleton;
    // The plate sits under the soles, square to the track.
    const plate = plus(ankle, 7, -25);
    const low = plus(plate, 34 * s, 34 * s);
    const high = plus(plate, -34 * s, -34 * s);
    // The rail runs parallel to the legs' push, below them. Its line is x + y = k.
    const k = hip.x + hip.y + 52;
    const railLow = pt(k - BASE_Y, BASE_Y);
    const railHigh = pt(hip.x + 158, k - (hip.x + 158));
    const shoe = pt(low.x + (k - low.x - low.y) / 2, low.y + (k - low.x - low.y) / 2);
    const back = (x: number, y: number) => {
      const a = rad(num(spec, 'torso'));
      return pt(hip.x + x * Math.cos(a) - y * Math.sin(a), hip.y + x * Math.sin(a) + y * Math.cos(a));
    };
    return (
      <>
        <Frame a={pt(hip.x - 52, BASE_Y)} b={pt(railHigh.x, BASE_Y)} c={c} />
        <Frame a={railHigh} b={pt(railHigh.x, BASE_Y)} c={c} />
        <Steel a={railLow} b={railHigh} c={c} w={11} />
        <Pad a={back(-41, 0)} b={back(-41, -96)} c={c} />
        <Pad a={pt(hip.x - 30, hip.y + 36)} b={pt(hip.x + 16, hip.y + 36)} c={c} />
        <Plate at={plus(plate, 22, -22)} c={c} turn={45} scale={0.8} />
        <Frame a={low} b={shoe} c={c} w={10} />
        <Circle cx={shoe.x} cy={shoe.y} r={7} fill={c.yellow} stroke={c.ink} strokeWidth={3} />
        <Steel a={high} b={low} c={c} w={12} />
      </>
    );
  },

  /** A seated calf-raise machine: a toe block, and a lever with a knee pad that the knees lift. */
  'machines.calf': ({ spec, frame, layer, colors: c }) => {
    const hip = pt(num(spec, 'x'), num(spec, 'y'));
    const ball = pt(num(spec, 'bx'), num(spec, 'by'));
    const { knee } = frame.skeleton;
    const seat = hip.y + 37;
    const pad = plus(knee, -12, -30);
    const pivot = pt(ball.x + 58, hip.y - 30);
    if (layer === 'back') {
      const d = unit(pivot, pad);
      return (
        <>
          <Frame a={pt(hip.x - 34, BASE_Y)} b={pt(pivot.x + 14, BASE_Y)} c={c} />
          <Frame a={pt(hip.x - 4, seat)} b={pt(hip.x - 4, BASE_Y)} c={c} />
          <Frame a={pivot} b={pt(pivot.x, BASE_Y)} c={c} />
          <Rect x={ball.x - 22} y={ball.y + 1} width={46} height={BASE_Y - ball.y - 1} rx={4} fill={c.frame} stroke={c.ink} strokeWidth={3} />
          <Pad a={pt(hip.x - 34, seat)} b={pt(hip.x + 22, seat)} c={c} />
          <Steel a={pivot} b={pad} c={c} w={9} />
          <Plate at={pt(pivot.x + d.x * 30, pivot.y + d.y * 30 + 4)} c={c} scale={0.7} />
          <Circle cx={pivot.x} cy={pivot.y} r={6} fill={c.yellow} stroke={c.ink} strokeWidth={3} />
        </>
      );
    }
    if (layer === 'mid') {
      return (
        <>
          <Steel a={pad} b={plus(pad, 0, -22)} c={c} w={8} />
          <Pad a={plus(pad, -20, 0)} b={plus(pad, 20, 0)} c={c} w={16} />
        </>
      );
    }
    return null;
  },
};
