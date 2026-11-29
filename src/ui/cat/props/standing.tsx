/**
 * Props for the "standing" batch of exercises. Each entry draws one prop kind, named by PropSpec.kind.
 * Coordinates are stage units (see src/logic/cat/rig.ts). Use the colours you are given, so dark
 * mode works. Outline everything with colors.ink, about 3 units wide, to match the flyer look.
 */
import { G, Line, Rect } from 'react-native-svg';

import { ANCHOR, FLOOR_Y, deg, type Vec } from '@/logic/cat/rig';

import type { CatColors } from '../colors';
import type { PropComponent } from './types';

/** A dumbbell seen from its side, held thumbs-up: the handle crosses the forearm. */
function SideDumbbell(props: { elbow: Vec; paw: Vec; c: CatColors }) {
  const { elbow, paw, c } = props;
  const turn = deg(Math.atan2(-(paw.x - elbow.x), paw.y - elbow.y));
  const head = (x: number) => (
    <>
      <Rect x={x - 8} y={-20} width={16} height={40} rx={5} fill={c.plate} stroke={c.ink} strokeWidth={3} />
      <Line x1={x} y1={-13} x2={x} y2={13} stroke={c.yellow} strokeWidth={2} strokeLinecap="round" />
    </>
  );
  return (
    <G transform={`translate(${paw.x} ${paw.y}) rotate(${turn})`}>
      <Line x1={-22} y1={0} x2={22} y2={0} stroke={c.ink} strokeWidth={9} strokeLinecap="round" />
      <Line x1={-22} y1={0} x2={22} y2={0} stroke={c.steel} strokeWidth={3.4} strokeLinecap="round" />
      {head(-25)}
      {head(25)}
    </G>
  );
}

export const standingProps: Record<string, PropComponent> = {
  /** Hammer-grip dumbbells in both paws. The paws are drawn over the handles. */
  'standing.hammer': ({ frame, layer, colors }) => {
    const sk = frame.skeleton;
    if (layer === 'back') return <SideDumbbell elbow={sk.farElbow} paw={sk.farPaw} c={colors} />;
    if (layer === 'mid') return <SideDumbbell elbow={sk.elbow} paw={sk.paw} c={colors} />;
    return null;
  },

  /** A low step under the toes, so the heels can drop below it. */
  'standing.step': ({ spec, layer, colors }) => {
    if (layer !== 'back') return null;
    const h = Number(spec.height ?? 14);
    const x = ANCHOR.x + 4;
    return (
      <G>
        <Rect x={x} y={FLOOR_Y - h} width={66} height={h} rx={2} fill={colors.frame} stroke={colors.ink} strokeWidth={6} strokeLinejoin="round" />
        <Line x1={x + 6} y1={FLOOR_Y - h + 1} x2={x + 60} y2={FLOOR_Y - h + 1} stroke={colors.yellow} strokeWidth={3} strokeLinecap="round" />
      </G>
    );
  },
};
