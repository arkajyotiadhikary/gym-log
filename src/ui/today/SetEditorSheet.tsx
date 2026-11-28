import { useState } from 'react';

import { formatWeight } from '@/logic/delta';
import type { SetNumbers } from '@/logic/types';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { Sheet } from '@/ui/Sheet';
import { Stepper } from '@/ui/Stepper';

const WEIGHT_STEP_KG = 2.5;

/** Changes a set's weight and reps with steppers. "Save set" also marks the set done. */
export function SetEditorSheet(props: {
  title: string;
  initial: SetNumbers;
  onSave: (numbers: SetNumbers) => void;
  onClose: () => void;
}) {
  const [numbers, setNumbers] = useState(props.initial);
  return (
    <Sheet visible title={props.title} onClose={props.onClose}>
      <Stepper
        label="Weight"
        value={formatWeight(numbers.weightKg)}
        unit={numbers.weightKg === 0 ? undefined : 'kg'}
        lessLabel="Less weight"
        moreLabel="More weight"
        canGoLower={numbers.weightKg > 0}
        onLess={() => setNumbers((n) => ({ ...n, weightKg: Math.max(0, n.weightKg - WEIGHT_STEP_KG) }))}
        onMore={() => setNumbers((n) => ({ ...n, weightKg: n.weightKg + WEIGHT_STEP_KG }))}
      />
      <Stepper
        label="Reps"
        value={String(numbers.reps)}
        lessLabel="Fewer reps"
        moreLabel="More reps"
        canGoLower={numbers.reps > 1}
        onLess={() => setNumbers((n) => ({ ...n, reps: Math.max(1, n.reps - 1) }))}
        onMore={() => setNumbers((n) => ({ ...n, reps: n.reps + 1 }))}
      />
      <PrimaryButton label="Save set" onPress={() => props.onSave(numbers)} />
    </Sheet>
  );
}
