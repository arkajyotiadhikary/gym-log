/**
 * Props for the "cable" batch of exercises. Each entry draws one prop kind, named by PropSpec.kind.
 * Coordinates are stage units (see src/logic/cat/rig.ts). Use the colours you are given, so dark
 * mode works. Everything is a flat shape with a thick ink outline, to match the flyer look.
 *
 *  cable.tower  the machine: a column, a pulley on an arm, a weight stack that rises as the cable
 *               is pulled out, the cable itself and the handle at the paws.
 *  cable.seat   a padded seat or low bench on a post, with an optional thigh roller.
 *  cable.plate  a slanted footplate on the floor.
 *  cable.mat    a thin mat on the floor.
 */
import { Circle, G, Line, Rect } from 'react-native-svg';

import { FLOOR_Y, type PropSpec, type Vec } from '@/logic/cat/rig';

import type { CatColors } from '../colors';
import type { PropComponent } from './types';

const num = (spec: PropSpec, key: string, fallback: number) => {
  const v = spec[key];
  return typeof v === 'number' ? v : fallback;
};

/** A steel rod with an ink edge. */
function Rod(props: { from: Vec; to: Vec; c: CatColors; width?: number; fill?: string }) {
  const w = props.width ?? 8;
  return (
    <>
      <Line x1={props.from.x} y1={props.from.y} x2={props.to.x} y2={props.to.y} stroke={props.c.ink} strokeWidth={w} strokeLinecap="round" />
      <Line x1={props.from.x} y1={props.from.y} x2={props.to.x} y2={props.to.y} stroke={props.fill ?? props.c.steel} strokeWidth={w * 0.4} strokeLinecap="round" />
    </>
  );
}

/** The slant of anything that runs from the far paw to the near paw (the same slant as a barbell). */
const ACROSS: Vec = { x: 0.974, y: 0.225 };

/**
 * spec: x (column centre), top (column top), px, py (pulley), rest (cable length when the stack is
 * down), handle ('rope' | 'bar' | 'wide' | 'vee'), behind (1 draws the cable behind the cat).
 */
const Tower: PropComponent = ({ spec, frame, layer, colors: c }) => {
  const x = num(spec, 'x', 345);
  const top = num(spec, 'top', 0);
  const pulley = { x: num(spec, 'px', 270), y: num(spec, 'py', 8) };
  const { paw, farPaw } = frame.skeleton;
  const grip = { x: (paw.x + farPaw.x) / 2, y: (paw.y + farPaw.y) / 2 };
  const length = Math.hypot(grip.x - pulley.x, grip.y - pulley.y);

  if (layer === 'back') {
    const rise = Math.min(70, Math.max(0, (length - num(spec, 'rest', length)) * 0.5));
    const stackTop = FLOOR_Y - 12 - 46 - rise;
    return (
      <G>
        <Rect x={x - 30} y={FLOOR_Y - 12} width={60} height={12} rx={3} fill={c.frame} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
        <Rect x={x - 9} y={top} width={18} height={FLOOR_Y - 12 - top} rx={3} fill={c.frame} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
        <Rod from={{ x, y: pulley.y }} to={pulley} c={c} width={12} fill={c.frame} />
        {/* the weight stack, hung from a thin cable */}
        <Line x1={x} y1={Math.min(top + 14, stackTop)} x2={x} y2={stackTop} stroke={c.stageInk} strokeWidth={3} />
        <Rect x={x - 21} y={stackTop} width={42} height={46} rx={3} fill={c.plate} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
        <Line x1={x - 17} y1={stackTop + 12} x2={x + 17} y2={stackTop + 12} stroke={c.steel} strokeWidth={2} />
        <Line x1={x - 17} y1={stackTop + 23} x2={x + 17} y2={stackTop + 23} stroke={c.steel} strokeWidth={2} />
        <Line x1={x - 17} y1={stackTop + 34} x2={x + 17} y2={stackTop + 34} stroke={c.steel} strokeWidth={2} />
        <Circle cx={x} cy={stackTop + 28.5} r={3.4} fill={c.yellow} stroke={c.ink} strokeWidth={1.5} />
        <Circle cx={pulley.x} cy={pulley.y} r={10} fill={c.steel} stroke={c.ink} strokeWidth={5} />
        <Circle cx={pulley.x} cy={pulley.y} r={2.4} fill={c.ink} />
      </G>
    );
  }

  const handle = spec.handle ?? 'bar';
  const cableLayer = spec.behind === 1 ? 'back' : 'mid';
  // The cable is drawn with the handle unless it has to pass behind the cat.
  const cable = <Line x1={pulley.x} y1={pulley.y} x2={grip.x} y2={grip.y} stroke={c.stageInk} strokeWidth={3.5} strokeLinecap="round" />;
  if (layer !== 'mid') return null;

  const ux = (grip.x - pulley.x) / (length || 1);
  const uy = (grip.y - pulley.y) / (length || 1);
  if (handle === 'rope' || handle === 'vee') {
    // Two strands split from a ring on the cable, one to each paw, each ending in a knob past the paw.
    const ring = { x: grip.x - ux * 24, y: grip.y - uy * 24 };
    const past = (p: Vec) => ({ x: p.x + ux * 15, y: p.y + uy * 15 });
    const fill = handle === 'rope' ? c.yellow : c.steel;
    return (
      <G>
        {cableLayer === 'mid' ? <Line x1={pulley.x} y1={pulley.y} x2={ring.x} y2={ring.y} stroke={c.stageInk} strokeWidth={3.5} strokeLinecap="round" /> : null}
        <Rod from={ring} to={past(farPaw)} c={c} width={8} fill={fill} />
        <Rod from={ring} to={past(paw)} c={c} width={8} fill={fill} />
        {handle === 'rope' ? (
          <>
            <Circle cx={past(farPaw).x} cy={past(farPaw).y} r={5} fill={c.ink} />
            <Circle cx={past(paw).x} cy={past(paw).y} r={5} fill={c.ink} />
          </>
        ) : null}
        <Circle cx={ring.x} cy={ring.y} r={4.5} fill={c.steel} stroke={c.ink} strokeWidth={3} />
      </G>
    );
  }
  const reach = handle === 'wide' ? 50 : 16;
  return (
    <G>
      {cableLayer === 'mid' ? cable : null}
      <Rod
        from={{ x: farPaw.x - ACROSS.x * reach, y: farPaw.y - ACROSS.y * reach }}
        to={{ x: paw.x + ACROSS.x * reach, y: paw.y + ACROSS.y * reach }}
        c={c}
        width={9}
      />
      <Circle cx={grip.x} cy={grip.y} r={4.5} fill={c.steel} stroke={c.ink} strokeWidth={3} />
    </G>
  );
};

/** The part of the cable that has to pass behind the cat (see Tower, behind: 1). */
const CableBehind: PropComponent = ({ spec, frame, layer, colors: c }) => {
  if (layer !== 'back') return null;
  const { paw, farPaw } = frame.skeleton;
  return (
    <Line
      x1={num(spec, 'px', 0)}
      y1={num(spec, 'py', 0)}
      x2={(paw.x + farPaw.x) / 2}
      y2={(paw.y + farPaw.y) / 2}
      stroke={c.stageInk}
      strokeWidth={3.5}
      strokeLinecap="round"
    />
  );
};

/** spec: x, y (middle of the seat top), w (width), rx, ry (a thigh roller, drawn in front; leave out for none). */
const Seat: PropComponent = ({ spec, layer, colors: c }) => {
  const x = num(spec, 'x', 170);
  const y = num(spec, 'y', 330);
  const w = num(spec, 'w', 70);
  const roller = typeof spec.rx === 'number' ? { x: spec.rx, y: num(spec, 'ry', y - 40) } : null;
  if (layer === 'back') {
    return (
      <G>
        <Rect x={x - 6} y={y + 8} width={12} height={FLOOR_Y - y - 14} fill={c.frame} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
        <Rect x={x - w * 0.36} y={FLOOR_Y - 9} width={w * 0.72} height={9} rx={3} fill={c.frame} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
        <Rect x={x - w / 2} y={y} width={w} height={14} rx={6} fill={c.pad} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
        {roller ? <Rod from={{ x: roller.x + 4, y: roller.y }} to={{ x: roller.x + 4, y: FLOOR_Y - 6 }} c={c} width={11} fill={c.frame} /> : null}
      </G>
    );
  }
  if (layer === 'front' && roller) {
    return <Rect x={roller.x - 15} y={roller.y - 9} width={30} height={18} rx={9} fill={c.pad} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />;
  }
  return null;
};

/** spec: x, y (middle of the plate), tilt (degrees from upright, positive leans away from the cat), h (length). */
const Plate: PropComponent = ({ spec, layer, colors: c }) => {
  if (layer !== 'back') return null;
  const x = num(spec, 'x', 240);
  const y = num(spec, 'y', 330);
  const h = num(spec, 'h', 56);
  return (
    <G>
      <Rod from={{ x: x + 4, y }} to={{ x: x + 26, y: FLOOR_Y - 5 }} c={c} width={10} fill={c.frame} />
      <G transform={`translate(${x} ${y}) rotate(${num(spec, 'tilt', 12)})`}>
        <Rect x={-5} y={-h / 2} width={10} height={h} rx={3} fill={c.steel} stroke={c.ink} strokeWidth={6} strokeLinejoin="round" />
      </G>
    </G>
  );
};

/** spec: x (middle), w (width). */
const Mat: PropComponent = ({ spec, layer, colors: c }) => {
  if (layer !== 'back') return null;
  const w = num(spec, 'w', 120);
  return <Rect x={num(spec, 'x', 160) - w / 2} y={FLOOR_Y - 8} width={w} height={8} rx={4} fill={c.pad} stroke={c.ink} strokeWidth={5} strokeLinejoin="round" />;
};

export const cableProps: Record<string, PropComponent> = {
  'cable.tower': Tower,
  'cable.behind': CableBehind,
  'cable.seat': Seat,
  'cable.plate': Plate,
  'cable.mat': Mat,
};
