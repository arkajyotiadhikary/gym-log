import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDelta, formatWeight } from '@/logic/delta';
import type { TodayExercise, TodayRow } from '@/logic/today';
import { CheckButton } from '@/ui/CheckButton';
import { Box, DashedRule, Ribbon, Stripes } from '@/ui/flyer';
import { borderWidth, fonts, minTouch, useTheme } from '@/ui/theme';

/** One exercise: a boxed card with a yellow header, one row per set, and "Add set". */
export function ExerciseCard(props: {
  exercise: TodayExercise;
  /** 1-based place on the day, shown in the red circle. */
  number: number;
  onToggle: (row: TodayRow) => void;
  onEdit: (row: TodayRow, setNumber: number) => void;
  onAddSet: () => void;
  /** Opens the cat coach for this exercise. */
  onShowInfo: () => void;
}) {
  const theme = useTheme();
  const { exercise } = props;
  const sets = exercise.rows.length;
  return (
    <Box style={styles.exercise}>
      <View style={[styles.head, { backgroundColor: theme.highlight, borderBottomColor: theme.border }]}>
        <View style={[styles.no, { backgroundColor: theme.accent }]}>
          <Text style={[styles.noText, { color: theme.accentInk }]}>{props.number}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${exercise.name}: show how to do it`}
          onPress={props.onShowInfo}
          style={styles.nameButton}>
          <Text accessibilityRole="header" style={[styles.name, { color: theme.highlightInk }]}>
            {exercise.name}
          </Text>
          <Text style={[styles.how, { color: theme.highlightInk, borderColor: theme.highlightInk }]}>?</Text>
        </Pressable>
        <Text style={[styles.sets, { color: theme.highlightInk }]}>
          {sets} {sets === 1 ? 'set' : 'sets'}
        </Text>
      </View>
      {exercise.rows.map((row, index) => (
        <Fragment key={row.setIndex}>
          {index > 0 ? <DashedRule /> : null}
          <View style={styles.row}>
            {/* A set that beat last time gets stripes behind it. */}
            {row.done && row.delta !== null ? <Stripes color={theme.pattern} /> : null}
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
        </Fragment>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={props.onAddSet}
        style={({ pressed }) => [styles.add, { borderTopColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
        <Text style={[styles.addText, { color: theme.link }]}>+ Add set</Text>
      </Pressable>
    </Box>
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
      {delta === null || !done ? null : <Ribbon label={formatDelta(delta)} />}
    </>
  );
}

const styles = StyleSheet.create({
  exercise: { marginBottom: 18 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 7, borderBottomWidth: borderWidth },
  no: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  noText: { fontFamily: fonts.numBold, fontSize: 17, lineHeight: 20 },
  nameButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: minTouch },
  name: { flexShrink: 1, fontFamily: fonts.display, fontSize: 17, textTransform: 'uppercase' },
  how: {
    fontFamily: fonts.display,
    fontSize: 11,
    width: 18,
    height: 18,
    lineHeight: 15,
    textAlign: 'center',
    borderWidth: 2,
    borderRadius: 9,
    overflow: 'hidden',
  },
  sets: { fontFamily: fonts.bodySemiBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 68, paddingLeft: 12, paddingRight: 6, overflow: 'hidden' },
  setNumber: { fontFamily: fonts.numBold, fontSize: 15, width: 26 },
  numbers: { flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', paddingVertical: 10, minHeight: minTouch },
  big: { fontFamily: fonts.numBold, fontSize: 36, lineHeight: 38 },
  unit: { fontFamily: fonts.bodySemiBold, fontSize: 14, marginLeft: 3, marginRight: 4 },
  times: { fontFamily: fonts.bodySemiBold, fontSize: 20, marginHorizontal: 6 },
  add: { borderTopWidth: borderWidth, minHeight: minTouch, justifyContent: 'center', paddingHorizontal: 12 },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 15, letterSpacing: 0.6, textTransform: 'uppercase' },
});
