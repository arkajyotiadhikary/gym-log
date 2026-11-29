import type { Move } from '../rig';
import { benchMoves } from './bench';
import { cableMoves } from './cable';
import { coreMoves, neutralMove } from './core';
import { machinesMoves } from './machines';
import { standingMoves } from './standing';

/** Every animated exercise, keyed by its exact built-in name. */
export const moves: Readonly<Record<string, Move>> = {
  ...coreMoves,
  ...benchMoves,
  ...standingMoves,
  ...cableMoves,
  ...machinesMoves,
};

export { neutralMove };

const byLowerName = new Map(Object.entries(moves).map(([name, move]) => [name.toLowerCase(), move]));

/** The animation for an exercise, or null when it has none yet (every user-made exercise). */
export function moveFor(name: string): Move | null {
  return byLowerName.get(name.trim().toLowerCase()) ?? null;
}
