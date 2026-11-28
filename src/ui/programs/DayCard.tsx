import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatWeight } from '@/logic/delta';
import type { DayDraft, DayExerciseDraft } from '@/logic/programDraft';
import type { Exercise, ExerciseId } from '@/logic/types';
import { IconButton } from '@/ui/IconButton';
import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from '@/ui/icons';
import { QuietButton } from '@/ui/QuietButton';
import { fonts, minTouch, useTheme } from '@/ui/theme';

/** "3 × 8 · 62.5 kg", or "3 × 8 · BW" at 0 kg. */
export function targetText(exercise: DayExerciseDraft): string {
  const weight = exercise.startWeightKg === 0 ? 'BW' : `${formatWeight(exercise.startWeightKg)} kg`;
  return `${exercise.targetSets} × ${exercise.targetReps} · ${weight}`;
}

/** One day of a program in the editor: its name, its exercises, and buttons to move or remove them. */
export function DayCard(props: {
  day: DayDraft;
  /** Shown while the name is empty; it is also the name the day gets on save. */
  placeholder: string;
  exerciseNames: ReadonlyMap<ExerciseId, Exercise>;
  isFirst: boolean;
  isLast: boolean;
  onRename: (name: string) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
  onAddExercise: () => void;
  onEditExercise: (exerciseId: ExerciseId) => void;
  onMoveExercise: (exerciseIndex: number, by: -1 | 1) => void;
}) {
  const theme = useTheme();
  const { day } = props;
  const name = day.name.trim() === '' ? props.placeholder : day.name;
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={styles.top}>
        <TextInput
          accessibilityLabel={`Name of ${name}`}
          value={day.name}
          onChangeText={props.onRename}
          placeholder={props.placeholder}
          placeholderTextColor={theme.muted}
          style={[styles.name, { color: theme.ink }]}
        />
        <IconButton label={`Move ${name} up`} disabled={props.isFirst} onPress={() => props.onMove(-1)}>
          <ArrowUpIcon size={22} color={theme.muted} />
        </IconButton>
        <IconButton label={`Move ${name} down`} disabled={props.isLast} onPress={() => props.onMove(1)}>
          <ArrowDownIcon size={22} color={theme.muted} />
        </IconButton>
        <IconButton label={`Remove ${name}`} onPress={props.onRemove}>
          <CloseIcon size={22} color={theme.muted} />
        </IconButton>
      </View>
      {day.exercises.map((exercise, index) => {
        const exerciseName = props.exerciseNames.get(exercise.exerciseId)?.name ?? 'Exercise';
        return (
          <View key={exercise.exerciseId} style={[styles.exercise, { borderTopColor: theme.line }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${exerciseName} in ${name}: ${targetText(exercise)}`}
              onPress={() => props.onEditExercise(exercise.exerciseId)}
              style={styles.exerciseMain}>
              <Text style={[styles.exerciseName, { color: theme.ink }]}>{exerciseName}</Text>
              <Text style={[styles.target, { color: theme.muted }]}>{targetText(exercise)}</Text>
            </Pressable>
            <IconButton
              label={`Move ${exerciseName} up in ${name}`}
              disabled={index === 0}
              onPress={() => props.onMoveExercise(index, -1)}>
              <ArrowUpIcon size={20} color={theme.muted} />
            </IconButton>
            <IconButton
              label={`Move ${exerciseName} down in ${name}`}
              disabled={index === day.exercises.length - 1}
              onPress={() => props.onMoveExercise(index, 1)}>
              <ArrowDownIcon size={20} color={theme.muted} />
            </IconButton>
          </View>
        );
      })}
      <View style={[styles.add, { borderTopColor: theme.line }]}>
        <QuietButton label="Add exercise" onPress={props.onAddExercise} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, marginBottom: 12, paddingLeft: 16, paddingRight: 4 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  name: { flex: 1, minWidth: 0, fontFamily: fonts.bodySemiBold, fontSize: 20, minHeight: minTouch },
  exercise: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderTopWidth: 1 },
  exerciseMain: { flex: 1, paddingVertical: 8 },
  exerciseName: { fontFamily: fonts.body, fontSize: 17 },
  target: { fontFamily: fonts.numMedium, fontSize: 17, marginTop: 2 },
  add: { borderTopWidth: 1, marginLeft: -4 },
});
