import { useState } from 'react';

import { formatWeight } from '@/logic/delta';
import type { DayExerciseDraft } from '@/logic/programDraft';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { QuietButton } from '@/ui/QuietButton';
import { Sheet } from '@/ui/Sheet';
import { Stepper } from '@/ui/Stepper';

const WEIGHT_STEP_KG = 2.5;

type Targets = Omit<DayExerciseDraft, 'exerciseId'>;

/** Sets the target sets, target reps and starting weight of an exercise in a day, or takes it out of the day. */
export function ExerciseTargetSheet(props: {
  title: string;
  initial: Targets;
  onSave: (targets: Targets) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [targets, setTargets] = useState<Targets>(props.initial);
  return (
    <Sheet visible title={props.title} onClose={props.onClose}>
      <Stepper
        label="Sets"
        value={String(targets.targetSets)}
        lessLabel="Fewer sets"
        moreLabel="More sets"
        canGoLower={targets.targetSets > 1}
        onLess={() => setTargets((t) => ({ ...t, targetSets: Math.max(1, t.targetSets - 1) }))}
        onMore={() => setTargets((t) => ({ ...t, targetSets: t.targetSets + 1 }))}
      />
      <Stepper
        label="Reps"
        value={String(targets.targetReps)}
        lessLabel="Fewer reps"
        moreLabel="More reps"
        canGoLower={targets.targetReps > 1}
        onLess={() => setTargets((t) => ({ ...t, targetReps: Math.max(1, t.targetReps - 1) }))}
        onMore={() => setTargets((t) => ({ ...t, targetReps: t.targetReps + 1 }))}
      />
      <Stepper
        label="Starting weight"
        value={formatWeight(targets.startWeightKg)}
        unit={targets.startWeightKg === 0 ? undefined : 'kg'}
        lessLabel="Less weight"
        moreLabel="More weight"
        canGoLower={targets.startWeightKg > 0}
        onLess={() => setTargets((t) => ({ ...t, startWeightKg: Math.max(0, t.startWeightKg - WEIGHT_STEP_KG) }))}
        onMore={() => setTargets((t) => ({ ...t, startWeightKg: t.startWeightKg + WEIGHT_STEP_KG }))}
      />
      <PrimaryButton label="Done" onPress={() => props.onSave(targets)} />
      <QuietButton label="Remove from this day" tone="muted" onPress={props.onRemove} />
    </Sheet>
  );
}
