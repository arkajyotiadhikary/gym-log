import type { SetNumbers } from './types';

export type Delta = { kind: 'kg'; amount: number } | { kind: 'reps'; amount: number };

/**
 * Weight above baseline: a kg delta, whatever the reps did.
 * Same weight and more reps: a reps delta. Otherwise null.
 */
export function delta(numbers: SetNumbers, baseline: SetNumbers): Delta | null {
  if (numbers.weightKg > baseline.weightKg) {
    return { kind: 'kg', amount: numbers.weightKg - baseline.weightKg };
  }
  if (numbers.weightKg === baseline.weightKg && numbers.reps > baseline.reps) {
    return { kind: 'reps', amount: numbers.reps - baseline.reps };
  }
  return null;
}

/** 0 → "BW", 22.5 → "22.5", 60 → "60". */
export function formatWeight(kg: number): string {
  return kg === 0 ? 'BW' : String(kg);
}

/** "+2.5 kg", "+1 rep", "+2 reps". */
export function formatDelta(d: Delta): string {
  if (d.kind === 'kg') return `+${d.amount} kg`;
  return `+${d.amount} ${d.amount === 1 ? 'rep' : 'reps'}`;
}
