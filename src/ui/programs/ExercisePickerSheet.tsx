import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { moveFor } from '@/logic/cat/moves';
import { exerciseInfo } from '@/logic/exerciseInfo';
import type { Exercise, ExerciseId } from '@/logic/types';
import { CatCoach } from '@/ui/cat/CatCoach';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { QuietButton } from '@/ui/QuietButton';
import { Sheet } from '@/ui/Sheet';
import { borderWidth, fonts, minTouch, useTheme } from '@/ui/theme';

import type { ExerciseActions } from './useProgramEditor';

type Mode =
  | { kind: 'list' }
  /** exercise null = a new exercise. */
  | { kind: 'form'; exercise: Exercise | null }
  | { kind: 'confirmDelete'; exercise: Exercise };

/**
 * Picks an exercise for a day. The same sheet makes a new exercise and renames, switches to
 * bodyweight, or deletes an existing one.
 */
export function ExercisePickerSheet(props: {
  dayName: string;
  /** Visible exercises only. */
  exercises: readonly Exercise[];
  /** Already in the day: shown, but they cannot be added twice. */
  inDay: ReadonlySet<ExerciseId>;
  actions: ExerciseActions;
  onPick: (exercise: Exercise) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>({ kind: 'list' });

  if (mode.kind === 'form') {
    const { exercise } = mode;
    return (
      <Sheet title={exercise === null ? 'New exercise' : 'Edit exercise'} onClose={props.onClose}>
        <ExerciseForm
          exercise={exercise}
          onSubmit={async (input) => {
            if (exercise === null) {
              props.onPick(await props.actions.create(input));
              return 'saved';
            }
            const result = await props.actions.update(exercise, input);
            if (result === 'saved') setMode({ kind: 'list' });
            return result;
          }}
          onDelete={exercise === null ? null : () => setMode({ kind: 'confirmDelete', exercise })}
        />
      </Sheet>
    );
  }

  if (mode.kind === 'confirmDelete') {
    return (
      <Sheet title={`Delete ${mode.exercise.name}?`} onClose={props.onClose}>
        <Text style={[styles.note, { color: theme.muted }]}>
          If you have logged sets of it, it is only hidden from this list and its history stays in Progress.
        </Text>
        <PrimaryButton
          label="Delete exercise"
          onPress={() => {
            void props.actions
              .remove(mode.exercise.id)
              .catch((error: unknown) => console.warn('Deleting the exercise failed', error))
              .then(() => setMode({ kind: 'list' }));
          }}
        />
      </Sheet>
    );
  }

  return (
    <Sheet title={`Add to ${props.dayName}`} onClose={props.onClose}>
      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
        {props.exercises.map((exercise, index) => {
          const added = props.inDay.has(exercise.id);
          return (
            <View key={exercise.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={added ? `${exercise.name}, already in this day` : `Add ${exercise.name}`}
                accessibilityState={{ disabled: added }}
                disabled={added}
                onPress={() => props.onPick(exercise)}
                style={styles.rowMain}>
                <CatPreview name={exercise.name} />
                <Text style={[styles.rowName, { color: added ? theme.muted : theme.ink }]}>{exercise.name}</Text>
                {added ? <Text style={[styles.rowHint, { color: theme.muted }]}>Added</Text> : null}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${exercise.name}`}
                onPress={() => setMode({ kind: 'form', exercise })}
                style={styles.rowEdit}>
                <Text style={[styles.rowEditText, { color: theme.muted }]}>Edit</Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
      <QuietButton label="New exercise" onPress={() => setMode({ kind: 'form', exercise: null })} />
    </Sheet>
  );
}

/** A small still picture of the cat doing the move, or an empty space of the same size. */
function CatPreview(props: { name: string }) {
  const move = moveFor(props.name);
  const info = exerciseInfo(props.name);
  if (move === null || info === null) return <View style={styles.preview} />;
  return (
    <View style={styles.preview}>
      <CatCoach move={move} main={info.main} helper={info.helper} width={44} animate={false} burst={false} tight />
    </View>
  );
}

function ExerciseForm(props: {
  exercise: Exercise | null;
  onSubmit: (input: { name: string; isBodyweight: boolean }) => Promise<'saved' | 'nameTaken'>;
  onDelete: (() => void) | null;
}) {
  const theme = useTheme();
  const [name, setName] = useState(props.exercise?.name ?? '');
  const [isBodyweight, setIsBodyweight] = useState(props.exercise?.isBodyweight ?? false);
  const [nameTaken, setNameTaken] = useState(false);
  return (
    <View>
      <Text style={[styles.label, { color: theme.muted }]}>Name</Text>
      <TextInput
        accessibilityLabel="Exercise name"
        autoFocus={props.exercise === null}
        value={name}
        onChangeText={(text) => {
          setName(text);
          setNameTaken(false);
        }}
        style={[styles.input, { color: theme.ink, backgroundColor: theme.ground, borderColor: theme.border }]}
      />
      {nameTaken ? (
        <Text accessibilityRole="alert" style={[styles.problem, { color: theme.ink }]}>
          Another exercise already has this name.
        </Text>
      ) : null}
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: theme.ink }]}>Bodyweight, no added weight</Text>
        <Switch
          accessibilityLabel="Bodyweight"
          value={isBodyweight}
          onValueChange={setIsBodyweight}
          trackColor={{ false: theme.line, true: theme.accent }}
        />
      </View>
      <PrimaryButton
        label={props.exercise === null ? 'Add exercise' : 'Save'}
        disabled={name.trim() === ''}
        onPress={() => {
          void props
            .onSubmit({ name, isBodyweight })
            .then((result) => setNameTaken(result === 'nameTaken'))
            .catch((error: unknown) => console.warn('Saving the exercise failed', error));
        }}
      />
      {props.onDelete === null ? null : <QuietButton label="Delete exercise" tone="muted" onPress={props.onDelete} />}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 360, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 },
  preview: { width: 44, height: 50 },
  rowName: { fontFamily: fonts.body, fontSize: 18, flexShrink: 1, flexGrow: 1 },
  rowHint: { fontFamily: fonts.body, fontSize: 15, marginHorizontal: 8 },
  rowEdit: { minWidth: 56, minHeight: minTouch, alignItems: 'flex-end', justifyContent: 'center', paddingLeft: 12 },
  rowEditText: { fontFamily: fonts.bodyMedium, fontSize: 16 },
  note: { fontFamily: fonts.body, fontSize: 17, marginBottom: 20 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  input: { fontFamily: fonts.bodySemiBold, fontSize: 20, minHeight: 56, borderWidth, paddingHorizontal: 14 },
  problem: { fontFamily: fonts.bodyMedium, fontSize: 15, marginTop: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    marginTop: 8,
    marginBottom: 12,
  },
  switchLabel: { fontFamily: fonts.body, fontSize: 17, flexShrink: 1 },
});
