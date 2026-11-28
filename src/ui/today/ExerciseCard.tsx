import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDelta, formatWeight } from '@/logic/delta';
import type { TodayExercise, TodayRow } from '@/logic/today';
import { CheckButton } from '@/ui/CheckButton';
import { fonts, minTouch, useTheme } from '@/ui/theme';

/** One exercise: its name, a card with one row per set, and "Add set". */
export function ExerciseCard(props: {
  exercise: TodayExercise;
  onToggle: (row: TodayRow) => void;
  onEdit: (row: TodayRow, setNumber: number) => void;
  onAddSet: () => void;
}) {
  const theme = useTheme();
  const { exercise } = props;
  return (
    <View style={styles.exercise}>
      <Text accessibilityRole="header" style={[styles.name, { color: theme.ink }]}>
        {exercise.name}
      </Text>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        {exercise.rows.map((row, index) => (
          <View
            key={row.setIndex}
            style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
            <Text style={[styles.setNumber, { color: theme.muted }]}>{index + 1}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit set ${index + 1}: ${
                row.numbers.weightKg === 0 ? 'bodyweight' : `${formatWeight(row.numbers.weightKg)} kilos`
              }, ${row.numbers.reps} reps`}
              onPress={() => props.onEdit(row, index + 1)}
              style={styles.numbers}>
              <SetNumbersText row={row} />
            </Pressable>
            <CheckButton done={row.done} label={`Set ${index + 1}`} onPress={() => props.onToggle(row)} />
          </View>
        ))}
      </View>
      <Pressable accessibilityRole="button" onPress={props.onAddSet} style={styles.add}>
        <Text style={[styles.addText, { color: theme.muted }]}>Add set</Text>
      </Pressable>
    </View>
  );
}

function SetNumbersText(props: { row: TodayRow }) {
  const theme = useTheme();
  const { numbers, delta, done } = props.row;
  return (
    <>
      <Text style={[styles.big, { color: theme.ink }]}>{formatWeight(numbers.weightKg)}</Text>
      {numbers.weightKg === 0 ? null : <Text style={[styles.unit, { color: theme.muted }]}>kg</Text>}
      <Text style={[styles.times, { color: theme.muted }]}>×</Text>
      <Text style={[styles.big, { color: theme.ink }]}>{numbers.reps}</Text>
      {/* The tag is for a set that was done, not for numbers that are only planned. */}
      {delta === null || !done ? null : (
        <View style={[styles.deltaPill, { backgroundColor: theme.accentSoft }]}>
          <Text style={[styles.deltaText, { color: theme.accent }]}>{formatDelta(delta)}</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  exercise: { marginBottom: 28 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginBottom: 10 },
  card: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingLeft: 16, paddingRight: 8 },
  setNumber: { fontFamily: fonts.numMedium, fontSize: 15, width: 32 },
  numbers: { flex: 1, flexDirection: 'row', alignItems: 'baseline', paddingVertical: 10, minHeight: minTouch },
  big: { fontFamily: fonts.numSemiBold, fontSize: 30, lineHeight: 32 },
  unit: { fontFamily: fonts.body, fontSize: 15, marginLeft: 4, marginRight: 6 },
  times: { fontFamily: fonts.body, fontSize: 20, marginHorizontal: 6 },
  deltaPill: { marginLeft: 10, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, alignSelf: 'center' },
  deltaText: { fontFamily: fonts.numSemiBold, fontSize: 14 },
  add: { marginTop: 8, paddingHorizontal: 4, minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start' },
  addText: { fontFamily: fonts.bodyMedium, fontSize: 17 },
});
