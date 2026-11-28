import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { TodayExercise, TodayRow, TodayView } from '@/logic/today';
import { ChevronDownIcon } from '@/ui/icons';
import { Placeholder } from '@/ui/Placeholder';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { fonts, useTheme } from '@/ui/theme';

import { DayPickerSheet } from './DayPickerSheet';
import { ExerciseCard } from './ExerciseCard';
import { SetEditorSheet } from './SetEditorSheet';
import { SummaryView } from './SummaryView';
import { useToday } from './useToday';

export function TodayScreen() {
  const theme = useTheme();
  const { state, actions } = useToday();
  const [editing, setEditing] = useState<{ exercise: TodayExercise; row: TodayRow; setNumber: number } | null>(null);
  const [pickingDay, setPickingDay] = useState(false);

  if (state.kind === 'loading') return <View style={[styles.screen, { backgroundColor: theme.ground }]} />;
  if (state.kind === 'noActiveProgram') {
    return <Placeholder title="Today" note="No program is active. Pick one in Programs." />;
  }
  if (state.kind === 'noDays') {
    return <Placeholder title="Today" note={`${state.programName} has no days yet. Add one in Programs.`} />;
  }
  if (state.kind === 'summary') {
    const { nextDay } = state.summary;
    return (
      <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
        <SummaryView summary={state.summary} />
        <Footer>
          <PrimaryButton label={nextDay === null ? 'Done' : `Start ${nextDay.name}`} onPress={actions.startNext} />
        </Footer>
      </SafeAreaView>
    );
  }

  const { view } = state;
  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Header view={view} onPickDay={() => setPickingDay(true)} />
        {view.exercises.length === 0 ? (
          <Text style={[styles.sub, { color: theme.muted }]}>This day has no exercises yet. Add some in Programs.</Text>
        ) : (
          view.exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.exerciseId}
              exercise={exercise}
              onToggle={(row) => actions.toggle(exercise, row)}
              onEdit={(row, setNumber) => setEditing({ exercise, row, setNumber })}
              onAddSet={() => actions.addSet(exercise)}
            />
          ))
        )}
      </ScrollView>
      <Footer>
        <PrimaryButton label="Finish workout" onPress={actions.finish} />
      </Footer>
      {editing === null ? null : (
        <SetEditorSheet
          title={`${editing.exercise.name}, set ${editing.setNumber}`}
          initial={editing.row.numbers}
          onClose={() => setEditing(null)}
          onSave={(numbers) => {
            actions.save(editing.exercise, editing.row, numbers);
            setEditing(null);
          }}
        />
      )}
      {pickingDay ? (
        <DayPickerSheet
          title={view.programName}
          days={view.pickerDays}
          onClose={() => setPickingDay(false)}
          onPick={(dayId) => {
            actions.pickDay(dayId);
            setPickingDay(false);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

function Header(props: { view: TodayView; onPickDay: () => void }) {
  const theme = useTheme();
  const { view } = props;
  const { done, total } = view.progress;
  const where =
    view.dayNumber === null
      ? view.programName
      : `Day ${view.dayNumber} of ${view.dayCount} in ${view.programName}`;
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${view.dayName} day, change day`}
        onPress={props.onPickDay}
        style={styles.dayButton}>
        <Text style={[styles.dayName, { color: theme.ink }]}>{view.dayName}</Text>
        <ChevronDownIcon size={26} color={theme.muted} />
      </Pressable>
      <Text style={[styles.sub, { color: theme.muted }]}>{where}</Text>
      <View style={styles.progress}>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Sets done"
          accessibilityValue={{ min: 0, max: total, now: done }}
          style={[styles.bar, { backgroundColor: theme.line }]}>
          <View
            style={[styles.barFill, { backgroundColor: theme.accent, width: `${total === 0 ? 0 : (done / total) * 100}%` }]}
          />
        </View>
        <Text style={[styles.count, { color: theme.muted }]}>
          {done} of {total}
        </Text>
      </View>
    </View>
  );
}

/** The bar that keeps the screen's main button above the tabs. */
function Footer(props: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.footer, { backgroundColor: theme.ground, borderTopColor: theme.line }]}>
      <View style={styles.footerInner}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  header: { marginBottom: 28 },
  dayButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6 },
  dayName: { fontFamily: fonts.numBold, fontSize: 64, lineHeight: 64 },
  sub: { fontFamily: fonts.body, fontSize: 17, marginTop: 6 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  bar: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  count: { fontFamily: fonts.numMedium, fontSize: 15, minWidth: 64, textAlign: 'right' },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  footerInner: { width: '100%', maxWidth: 480, alignSelf: 'center' },
});
