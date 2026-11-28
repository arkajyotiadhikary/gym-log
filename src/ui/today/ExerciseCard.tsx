import { StyleSheet, Text, View } from 'react-native';

import { formatDelta, formatWeight } from '@/logic/delta';
import type { TodayExercise, TodayRow } from '@/logic/today';
import { CheckButton } from '@/ui/CheckButton';
import { fonts, useTheme } from '@/ui/theme';

/** One exercise: its name and a card with one row per set. */
export function ExerciseCard(props: { exercise: TodayExercise }) {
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
            <SetNumbersText row={row} />
            <CheckButton done={row.done} label={`Set ${index + 1} done`} />
          </View>
        ))}
      </View>
    </View>
  );
}

function SetNumbersText(props: { row: TodayRow }) {
  const theme = useTheme();
  const { numbers, delta } = props.row;
  return (
    <View style={styles.numbers}>
      <Text style={[styles.big, { color: theme.ink }]}>{formatWeight(numbers.weightKg)}</Text>
      {numbers.weightKg === 0 ? null : <Text style={[styles.unit, { color: theme.muted }]}>kg</Text>}
      <Text style={[styles.times, { color: theme.muted }]}>×</Text>
      <Text style={[styles.big, { color: theme.ink }]}>{numbers.reps}</Text>
      {delta === null ? null : (
        <View style={[styles.deltaPill, { backgroundColor: theme.accentSoft }]}>
          <Text style={[styles.deltaText, { color: theme.accent }]}>{formatDelta(delta)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  exercise: { marginBottom: 28 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginBottom: 10 },
  card: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingLeft: 16, paddingRight: 8 },
  setNumber: { fontFamily: fonts.numMedium, fontSize: 15, width: 32 },
  numbers: { flex: 1, flexDirection: 'row', alignItems: 'baseline', paddingVertical: 10 },
  big: { fontFamily: fonts.numSemiBold, fontSize: 30, lineHeight: 32 },
  unit: { fontFamily: fonts.body, fontSize: 15, marginLeft: 4, marginRight: 6 },
  times: { fontFamily: fonts.body, fontSize: 20, marginHorizontal: 6 },
  deltaPill: { marginLeft: 10, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, alignSelf: 'center' },
  deltaText: { fontFamily: fonts.numSemiBold, fontSize: 14 },
});
