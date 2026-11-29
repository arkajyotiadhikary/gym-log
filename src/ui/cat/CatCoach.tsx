/**
 * The cat coach: a muscular kawaii cat that shows one exercise in a loop, with the worked muscles
 * lit up. All the maths is in src/logic/cat; this file only draws what catFrame() returns.
 * The art was designed in docs/2026-11-29-cat-coach/cat-prototype.html.
 */
import { Fragment, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Pattern, Rect } from 'react-native-svg';

import { catFrame, type CatFrame } from '@/logic/cat/frame';
import { FLOOR_Y, STAGE, wrap, type Move, type Vec } from '@/logic/cat/rig';
import type { MuscleId } from '@/logic/exerciseInfo';

import { useCatColors, type CatColors } from './colors';
import { propKinds, type PropLayer } from './props';

const hidden = { 'aria-hidden': true } as const;

// ---------- body part outlines, each in its own frame ----------
const TORSO = 'M -22 6 C -30 -10 -28 -28 -30 -46 C -37 -62 -39 -84 -29 -96 C -18 -109 12 -111 28 -101 C 47 -91 49 -66 37 -52 C 28 -44 28 -26 24 -6 C 22 9 0 12 -22 6 Z';
const THIGH = 'M -30 -6 C -35 16 -27 40 -21 52 Q 0 62 21 52 C 29 36 36 14 29 -8 Q 0 -20 -30 -6 Z';
const SHIN = 'M -21 -3 C -31 10 -23 30 -15 46 L 15 46 C 18 30 21 12 20 -3 Q 0 -12 -21 -3 Z';
const FOOT = 'M -17 -7 C -22 8 -17 14 -6 14 L 36 14 C 50 14 50 -2 38 -6 C 24 -11 6 -12 -17 -7 Z';
const UPPER = 'M -19 -8 C -24 14 -17 38 -12 54 L 12 54 C 18 38 24 14 19 -8 Q 0 -25 -19 -8 Z';
const FORE = 'M -13 -3 C -18 14 -13 33 -9 46 L 9 46 C 13 33 18 14 13 -3 Q 0 -10 -13 -3 Z';
const EAR_BACK = 'M -22 -52 Q -28 -84 -21 -82 Q -11 -76 -4 -64 Z';
const EAR_FRONT = 'M 0 -62 Q 8 -92 15 -89 Q 23 -81 29 -61 Z';

const MUSCLE_PATHS: Partial<Record<MuscleId, { seg: 'torso' | 'thigh' | 'shin' | 'upper' | 'fore'; d: string }>> = {
  traps: { seg: 'torso', d: 'M -31 -90 C -22 -107 8 -110 22 -104 C 8 -99 -10 -93 -25 -80 Z' },
  upperBack: { seg: 'torso', d: 'M -34 -82 C -26 -82 -18 -76 -16 -64 C -24 -64 -31 -69 -36 -74 Z' },
  chest: { seg: 'torso', d: 'M 11 -99 C 36 -101 50 -77 37 -56 C 27 -49 13 -55 10 -66 Z' },
  lats: { seg: 'torso', d: 'M -35 -68 C -24 -62 -15 -52 -15 -36 C -27 -44 -36 -54 -35 -68 Z' },
  abs: { seg: 'torso', d: 'M 12 -49 C 26 -47 28 -28 23 -5 L 11 -5 C 9 -27 9 -41 12 -49 Z' },
  lowerBack: { seg: 'torso', d: 'M -29 -38 C -19 -27 -18 -12 -18 1 L -22 5 C -28 -9 -29 -23 -29 -38 Z' },
  quads: { seg: 'thigh', d: 'M 5 -8 C 30 -8 37 20 24 47 C 17 54 9 51 7 44 C 3 28 3 12 5 -8 Z' },
  hamstrings: { seg: 'thigh', d: 'M -2 21 C -27 16 -31 33 -20 47 C -13 52 -6 47 -4 41 C -3 34 -2 27 -2 21 Z' },
  calves: { seg: 'shin', d: 'M -3 1 C -31 4 -29 25 -14 40 C -8 28 -4 14 -3 1 Z' },
  frontDelt: { seg: 'upper', d: 'M 0 -19 C 18 -19 25 2 17 21 C 9 14 3 2 0 -19 Z' },
  rearDelt: { seg: 'upper', d: 'M 0 -19 C -18 -19 -25 2 -17 21 C -9 14 -3 2 0 -19 Z' },
  sideDelt: { seg: 'upper', d: 'M -15 16 C -24 0 -16 -19 0 -19 C 16 -19 24 0 15 16 C 9 10 4 7 0 7 C -4 7 -9 10 -15 16 Z' },
  triceps: { seg: 'upper', d: 'M -5 17 C -22 20 -21 41 -9 50 C -5 40 -4 28 -5 17 Z' },
  forearms: { seg: 'fore', d: 'M -11 0 C 11 -2 16 14 9 30 C 2 21 -6 11 -11 0 Z' },
};
const BICEPS = 'M 5 17 C 21 20 21 41 9 50 C 5 40 4 28 5 17 Z';

/** The flyer burst behind the cat: 28 rays from one point. */
const BURST = (() => {
  const cx = 200, cy = 190, n = 28;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = a0 + Math.PI / n;
    d += `M ${cx} ${cy} L ${cx + Math.cos(a0) * 420} ${cy + Math.sin(a0) * 420} L ${cx + Math.cos(a1) * 420} ${cy + Math.sin(a1) * 420} Z `;
  }
  return d;
})();

type Paint = { fill: string; stroke?: string; strokeWidth?: number; strokeLinejoin?: 'round' };

export type CatCoachProps = {
  move: Move;
  main: readonly MuscleId[];
  helper: readonly MuscleId[];
  /** Width on screen. The height follows the stage's shape. */
  width: number;
  /** Plays the loop. false shows the move's calm still picture (for "reduce motion" and previews). */
  animate: boolean;
  /** Freezes the loop at this time (0 to 1), face and all. For the cat lab and tests. */
  t?: number;
  /** Written down the left side. */
  /** Draws the flyer burst behind the cat. */
  burst?: boolean;
  /** Zooms in on the middle of the stage, for small previews. */
  tight?: boolean;
};

const TIGHT = { x: 60, y: 60, width: 280, height: 320 } as const;

export function CatCoach(props: CatCoachProps) {
  const colors = useCatColors();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clock = useLoopClock(props.animate && props.t === undefined);
  const { move } = props;
  const frozen = props.t !== undefined;
  const still = !frozen && !props.animate;
  const t = frozen ? (props.t as number) : still ? move.still : wrap(clock / move.period);
  const frame = useMemo(() => catFrame(move, t, still), [move, t, still]);
  const box = props.tight ? TIGHT : STAGE;
  const height = (props.width * box.height) / box.width;
  return (
    <View style={{ width: props.width, height }} {...hidden}>
      <Svg width={props.width} height={height} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
        <CatArt frame={frame} move={move} colors={colors} id={id} main={props.main} helper={props.helper} burst={props.burst !== false} />
      </Svg>
    </View>
  );
}

/** A clock in seconds that ticks about 30 times a second while running. */
function useLoopClock(running: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    let handle = 0;
    let start: number | null = null;
    let last = -1;
    const tick = (now: number) => {
      if (start === null) start = now;
      if (now - last >= 32) {
        last = now;
        setSeconds((now - start) / 1000);
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [running]);
  return seconds;
}

function CatArt(props: {
  frame: CatFrame;
  move: Move;
  colors: CatColors;
  id: string;
  main: readonly MuscleId[];
  helper: readonly MuscleId[];
  burst: boolean;
}) {
  const { frame, colors: c, id } = props;
  const { seg, skeleton: sk } = frame;
  const dots = `dots${id}`;
  const tone = `tone${id}`;
  const headClip = `head${id}`;

  const ink: Paint = { fill: c.ink, stroke: c.ink, strokeWidth: 8, strokeLinejoin: 'round' };
  const fur: Paint = { fill: c.fur };
  const far: Paint = { fill: `url(#${tone})` };
  const sticker: Paint | null = c.sticker ? { fill: c.sticker, stroke: c.sticker, strokeWidth: 17, strokeLinejoin: 'round' } : null;

  const torso = (paint: Paint) => (
    <G transform={seg.torso}>
      <Path d={TORSO} {...paint} />
    </G>
  );
  const leg = (paint: Paint, which: 'near' | 'far') => (
    <>
      <G transform={which === 'near' ? seg.thigh : seg.farThigh}>
        <Circle cx={-10} cy={-2} r={27} {...paint} />
        <Path d={THIGH} {...paint} />
      </G>
      <G transform={which === 'near' ? seg.shin : seg.farShin}>
        <Path d={SHIN} {...paint} />
      </G>
      <G transform={which === 'near' ? seg.foot : seg.farFoot}>
        <Path d={FOOT} {...paint} />
      </G>
    </>
  );
  const arm = (paint: Paint, which: 'near' | 'far') => (
    <>
      <G transform={which === 'near' ? seg.upper : seg.farUpper}>
        <Path d={UPPER} {...paint} />
        <G transform={frame.flex}>
          <Ellipse cx={12} cy={31} rx={8} ry={15} {...paint} />
        </G>
      </G>
      <G transform={which === 'near' ? seg.fore : seg.farFore}>
        <Path d={FORE} {...paint} />
      </G>
      <G transform={which === 'near' ? seg.paw : seg.farPaw}>
        <Circle r={13} {...paint} />
      </G>
    </>
  );
  const head = (paint: Paint) => (
    <G transform={seg.head}>
      <G transform={frame.ears.back}>
        <Path d={EAR_BACK} {...paint} />
      </G>
      <G transform={frame.ears.front}>
        <Path d={EAR_FRONT} {...paint} />
      </G>
      <Ellipse cx={4} cy={-38} rx={37} ry={32} {...paint} />
      <Ellipse cx={30} cy={-23} rx={10} ry={8} {...paint} />
    </G>
  );

  const muscle = (m: MuscleId, d: string, key?: string) => {
    if (props.main.includes(m)) return <Path key={key ?? m} d={d} fill={`url(#${dots})`} stroke={c.ink} strokeWidth={2} strokeLinejoin="round" />;
    if (props.helper.includes(m)) return <Path key={key ?? m} d={d} fill={c.helper} stroke={c.ink} strokeWidth={1.6} strokeLinejoin="round" />;
    return null;
  };
  const musclesOn = (s: 'torso' | 'thigh' | 'shin' | 'upper' | 'fore') =>
    (Object.keys(MUSCLE_PATHS) as MuscleId[])
      .filter((m) => MUSCLE_PATHS[m]?.seg === s)
      .map((m) => muscle(m, (MUSCLE_PATHS[m] as { d: string }).d));

  const props_ = (layer: PropLayer) =>
    (props.move.props ?? []).map((spec, i) => {
      const Prop = propKinds[spec.kind];
      return Prop ? <Fragment key={`${layer}${i}`}>{Prop({ spec, frame, layer, colors: c })}</Fragment> : null;
    });

  const detail = { fill: 'none', stroke: c.ink, strokeLinecap: 'round' as const };
  const bb = frame.barbell;
  const db = frame.dumbbells;

  return (
    <>
      <Defs>
        <Pattern id={dots} width={6} height={6} patternUnits="userSpaceOnUse">
          <Rect width={6} height={6} fill={c.main} />
          <Circle cx={3} cy={3} r={1.1} fill={c.mainDot} />
        </Pattern>
        <Pattern id={tone} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <Rect width={5} height={5} fill={c.furFar} />
          <Circle cx={2.5} cy={2.5} r={1.05} fill={c.ink} opacity={0.5} />
        </Pattern>
        <ClipPath id={headClip}>
          <Ellipse cx={4} cy={-38} rx={37} ry={32} />
        </ClipPath>
      </Defs>

      {props.burst ? (
        <G opacity={0.3 + 0.45 * frame.push} transform={`rotate(${frame.push * 3} 200 190)`}>
          <Path d={BURST} fill={c.burst} />
        </G>
      ) : null}
      <Ellipse cx={frame.shadowX} cy={FLOOR_Y} rx={80} ry={7} fill={c.stageInk} opacity={0.15} />
      <Line x1={20} y1={FLOOR_Y} x2={380} y2={FLOOR_Y} stroke={c.stageInk} strokeWidth={3} />

      {props_('back')}

      {bb ? (
        <>
          <Bar from={bb.farEnd} to={bb.grip} c={c} />
          <PlateArt at={bb.far} c={c} />
        </>
      ) : null}

      {/* Far arm and far leg: shaded with screentone */}
      {sticker ? arm(sticker, 'far') : null}
      {arm(ink, 'far')}
      {arm(far, 'far')}
      {db ? (
        <G transform={`translate(${db.far.x} ${db.far.y})`}>
          <DumbbellBack c={c} />
          <DumbbellFront c={c} />
        </G>
      ) : null}
      {sticker ? leg(sticker, 'far') : null}
      {leg(ink, 'far')}
      {leg(far, 'far')}

      {/* Tail */}
      {c.sticker ? <Path d={frame.tail.d} fill="none" stroke={c.sticker} strokeWidth={30} strokeLinecap="round" /> : null}
      <Path d={frame.tail.d} fill="none" stroke={c.ink} strokeWidth={22} strokeLinecap="round" />
      <Path d={frame.tail.d} fill="none" stroke={c.fur} strokeWidth={13} strokeLinecap="round" />
      <Circle cx={frame.tail.tip.x} cy={frame.tail.tip.y} r={7.5} fill={c.ink} />

      {/* Near body: torso and legs share one outline, so there is no seam at the hip */}
      {sticker ? (
        <>
          {torso(sticker)}
          {leg(sticker, 'near')}
          {head(sticker)}
          {arm(sticker, 'near')}
        </>
      ) : null}
      {torso(ink)}
      {leg(ink, 'near')}
      {torso(fur)}
      {leg(fur, 'near')}

      <G transform={seg.torso}>
        {musclesOn('torso')}
        <Path d="M 13 -57 Q 27 -50 38 -57" {...detail} strokeWidth={2} opacity={0.8} />
        <Path d="M 13 -39 L 25 -39 M 13 -28 L 26 -28 M 13 -17 L 24 -17" {...detail} strokeWidth={1.6} opacity={0.8} />
      </G>
      <G transform={seg.thigh}>
        {muscle('glutes', 'M -11 -23 A 21 21 0 1 0 -10.99 -23 Z')}
        {musclesOn('thigh')}
        <Path d="M 14 6 Q 20 26 14 43" {...detail} strokeWidth={2} opacity={0.8} />
      </G>
      <G transform={seg.shin}>{musclesOn('shin')}</G>
      <G transform={seg.foot}>
        <Path d="M 29 5 L 29 13 M 38 3 L 38 13" {...detail} strokeWidth={1.8} />
      </G>

      {/* Head */}
      <Path d={frame.ribbons} fill="none" stroke={c.ink} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={frame.ribbons} fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      {head(ink)}
      {head(fur)}
      <G transform={seg.head}>
        <Path d="M -34 -62 C -12 -78 -4 -64 -8 -50 C -14 -36 -28 -32 -44 -38 Z" clipPath={`url(#${headClip})`} fill={c.ink} />
        <G transform={frame.ears.back}>
          <Path d="M -18 -56 Q -22 -75 -19 -74 Q -13 -70 -9 -63 Z" fill={c.pink} />
        </G>
        <G transform={frame.ears.front}>
          <Path d="M 6 -64 Q 11 -84 15 -83 Q 20 -77 23 -63 Z" fill={c.pink} />
        </G>
        {/* headband (hachimaki) with 力, "strength", drawn as strokes so no Japanese font is needed */}
        <Path d="M -34 -55 Q 4 -76 41 -53 L 40 -44 Q 4 -65 -35 -46 Z" fill="#FFFFFF" stroke={c.ink} strokeWidth={2.5} strokeLinejoin="round" />
        <G transform="rotate(-6 6 -56)">
          <Path d="M 1 -61 L 11 -61 Q 11 -52 7 -51 M 6.5 -65 Q 6 -56 0 -51.5" fill="none" stroke={c.red} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </G>
        <Face face={frame.face} c={c} />
        <Ellipse cx={11} cy={-18} rx={8} ry={4.6} fill="#FF8FA0" opacity={0.75} />
        <Path d="M 6 -16 L 8 -20 M 10 -16 L 12 -20 M 14 -16 L 16 -20" {...detail} strokeWidth={1.1} />
        <Path d="M 36 -28 L 41 -28 L 38.5 -25 Z" fill="#FF6F86" stroke={c.ink} strokeWidth={1.2} strokeLinejoin="round" />
        <Path d="M 33.5 -21 Q 35.8 -18.6 38.5 -21.4 Q 41 -18.6 43 -21" {...detail} strokeWidth={1.5} />
        <Path d="M 33 -24 L 52 -28 M 33 -21 L 52 -19" {...detail} strokeWidth={1.1} />
        {frame.sweat ? (
          <G transform={`translate(${frame.sweat.x} ${frame.sweat.y})`}>
            <Path d="M 40 -66 Q 46 -58 44 -54 Q 40 -50 37 -55 Q 36 -59 40 -66 Z" fill="#8FD8FF" stroke={c.ink} strokeWidth={1.5} />
          </G>
        ) : null}
      </G>

      {db ? (
        <G transform={`translate(${db.near.x} ${db.near.y})`}>
          <DumbbellBack c={c} />
        </G>
      ) : null}

      {props_('mid')}

      {/* Near arm */}
      {arm(ink, 'near')}
      {arm(fur, 'near')}
      <G transform={seg.upper}>
        {muscle('sideDelt', MUSCLE_PATHS.sideDelt!.d)}
        {props.main.includes('sideDelt') || props.helper.includes('sideDelt') ? null : (
          <>
            {muscle('frontDelt', MUSCLE_PATHS.frontDelt!.d)}
            {muscle('rearDelt', MUSCLE_PATHS.rearDelt!.d)}
          </>
        )}
        <G transform={frame.flex}>{muscle('biceps', BICEPS)}</G>
        {muscle('triceps', MUSCLE_PATHS.triceps!.d)}
        <Path d="M -13 17 Q 0 25 13 17" {...detail} strokeWidth={2} opacity={0.8} />
      </G>
      <G transform={seg.fore}>{musclesOn('fore')}</G>
      {bb ? <Bar from={bb.grip} to={bb.nearEnd} c={c} /> : null}
      <G transform={seg.paw}>
        <Path d="M -12.5 1 C -13 10 -7 14.5 0 14.5 C 7 14.5 13 10 12.5 1 C 6 -2 -6 -2 -12.5 1 Z" fill={c.fur} stroke={c.ink} strokeWidth={2.6} strokeLinejoin="round" />
        <Path d="M -4.5 5 L -4 12 M 4.5 5 L 4 12" {...detail} strokeWidth={1.6} />
      </G>
      {db ? (
        <G transform={`translate(${db.near.x} ${db.near.y})`}>
          <DumbbellFront c={c} />
        </G>
      ) : null}
      {bb ? <PlateArt at={bb.near} c={c} /> : null}

      {props_('front')}
    </>
  );
}

function Face(props: { face: CatFrame['face']; c: CatColors }) {
  const { c } = props;
  const detail = { fill: 'none', stroke: c.ink, strokeLinecap: 'round' as const };
  if (props.face === 'squint') return <Path d="M 15 -39 L 26 -32 L 15 -25" {...detail} strokeWidth={3.2} strokeLinejoin="round" />;
  if (props.face === 'blink') return <Path d="M 13.5 -31 Q 21 -24 28.5 -31" {...detail} strokeWidth={3} />;
  return (
    <>
      <Path d="M 15 -43 L 24 -41" {...detail} strokeWidth={2.2} />
      <Ellipse cx={21} cy={-31} rx={7.5} ry={9.5} fill={c.ink} />
      <Ellipse cx={21} cy={-26} rx={5} ry={3.6} fill="#4B4E8C" />
      <Circle cx={23.8} cy={-35} r={3.3} fill="#FFFFFF" />
      <Circle cx={18.3} cy={-26.6} r={1.6} fill="#FFFFFF" />
      <Path d="M 13.6 -35 L 9.5 -38" {...detail} strokeWidth={2} />
    </>
  );
}

/** A steel bar with an ink edge. */
export function Bar(props: { from: Vec; to: Vec; c: CatColors; width?: number }) {
  const w = props.width ?? 8;
  return (
    <>
      <Line x1={props.from.x} y1={props.from.y} x2={props.to.x} y2={props.to.y} stroke={props.c.ink} strokeWidth={w} strokeLinecap="round" />
      <Line x1={props.from.x} y1={props.from.y} x2={props.to.x} y2={props.to.y} stroke={props.c.steel} strokeWidth={w * 0.38} strokeLinecap="round" />
    </>
  );
}

/** A plate seen a little from the front, so it looks like an oval. */
export function PlateArt(props: { at: Vec; c: CatColors; scale?: number }) {
  const { c } = props;
  return (
    <G transform={`translate(${props.at.x} ${props.at.y}) scale(${props.scale ?? 1})`}>
      <Ellipse cx={-5} rx={13} ry={35} fill={c.ink} />
      <Ellipse rx={13} ry={35} fill={c.plate} stroke={c.ink} strokeWidth={2.5} />
      <Ellipse rx={8.5} ry={25} fill="none" stroke={c.yellow} strokeWidth={2} />
      <Ellipse rx={2.6} ry={5} fill={c.steel} />
    </G>
  );
}

function DumbbellHead(props: { x: number; y: number; c: CatColors }) {
  const { c } = props;
  return (
    <G transform={`translate(${props.x} ${props.y})`}>
      <Ellipse cx={-6} rx={10} ry={22} fill={c.ink} />
      <Ellipse rx={10} ry={22} fill={c.plate} stroke={c.ink} strokeWidth={2.5} />
      <Ellipse rx={5.6} ry={14} fill="none" stroke={c.yellow} strokeWidth={2} />
      <Ellipse rx={1.8} ry={3.4} fill={c.steel} />
    </G>
  );
}

/** The handle and the far head of a dumbbell held at (0, 0). Drawn behind the paw. */
export function DumbbellBack(props: { c: CatColors }): ReactNode {
  return (
    <>
      <Bar from={{ x: -21, y: -5.5 }} to={{ x: 21, y: 5.5 }} c={props.c} width={9} />
      <DumbbellHead x={-21} y={-5.5} c={props.c} />
    </>
  );
}

/** The near head of a dumbbell held at (0, 0). Drawn in front of the paw. */
export function DumbbellFront(props: { c: CatColors }): ReactNode {
  return <DumbbellHead x={22} y={5.8} c={props.c} />;
}
