import { benchProps } from './bench';
import { cableProps } from './cable';
import { machinesProps } from './machines';
import { standingProps } from './standing';
import type { PropComponent } from './types';

export type { PropComponent, PropLayer, PropProps } from './types';

/** Every prop kind, by PropSpec.kind. Each batch owns its own file. */
export const propKinds: Readonly<Record<string, PropComponent>> = {
  ...benchProps,
  ...standingProps,
  ...cableProps,
  ...machinesProps,
};
