import type { ReactElement } from 'react';

import type { CatFrame } from '@/logic/cat/frame';
import type { PropSpec } from '@/logic/cat/rig';

import type { CatColors } from '../colors';

/**
 * Where a prop is drawn:
 *  back:  behind the whole cat (benches, machine frames, the cable stack)
 *  mid:   in front of the body and head, behind the near arm (a cable line, a handle the far paw holds)
 *  front: in front of everything (a pad over the shin, the near upright of a rack)
 */
export type PropLayer = 'back' | 'mid' | 'front';

export type PropProps = { spec: PropSpec; frame: CatFrame; layer: PropLayer; colors: CatColors };

/** Draws one kind of prop. Return null for layers it does not use. Coordinates are stage units. */
export type PropComponent = (props: PropProps) => ReactElement | null;
