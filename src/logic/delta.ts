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

/** { amount: "+2.5", unit: "kg" }, { amount: "+1", unit: "rep" }. */
export function deltaParts(d: Delta): { amount: string; unit: string } {
  const unit = d.kind === 'kg' ? 'kg' : d.amount === 1 ? 'rep' : 'reps';
  return { amount: `+${d.amount}`, unit };
}

/** "+2.5 kg", "+1 rep", "+2 reps". */
export function formatDelta(d: Delta): string {
  const { amount, unit } = deltaParts(d);
  return `${amount} ${unit}`;
}

/** The delta to shout about: any kg gain beats a reps gain, then the larger amount wins. Null if none. */
export function biggestDelta(deltas: readonly (Delta | null)[]): Delta | null {
  let best: Delta | null = null;
  for (const d of deltas) {
    if (d === null) continue;
    if (best === null || (d.kind === 'kg' && best.kind === 'reps') || (d.kind === best.kind && d.amount > best.amount)) {
      best = d;
    }
  }
  return best;
}
