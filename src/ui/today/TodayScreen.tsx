import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { TodayView } from '@/logic/today';
import { Placeholder } from '@/ui/Placeholder';
import { fonts, useTheme } from '@/ui/theme';

import { ExerciseCard } from './ExerciseCard';
import { useToday } from './useToday';

export function TodayScreen() {
  const theme = useTheme();
  const { state } = useToday();

  if (state.kind === 'loading') return <View style={[styles.screen, { backgroundColor: theme.ground }]} />;
  if (state.kind === 'noActiveProgram') {
    return <Placeholder title="Today" note="No program is active. Pick one in Programs." />;
  }
  if (state.kind === 'noDays') {
    return <Placeholder title="Today" note={`${state.programName} has no days yet. Add one in Programs.`} />;
  }

  const { view } = state;
  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Header view={view} />
        {view.exercises.length === 0 ? (
          <Text style={[styles.sub, { color: theme.muted }]}>This day has no exercises yet. Add some in Programs.</Text>
        ) : (
          view.exercises.map((exercise) => <ExerciseCard key={exercise.exerciseId} exercise={exercise} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Header(props: { view: TodayView }) {
  const theme = useTheme();
  const { view } = props;
  const { done, total } = view.progress;
  const where =
    view.dayNumber === null
      ? view.programName
      : `Day ${view.dayNumber} of ${view.dayCount} in ${view.programName}`;
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[styles.dayName, { color: theme.ink }]}>
        {view.dayName}
      </Text>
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingBottom: 132 },
  header: { marginBottom: 28 },
  dayName: { fontFamily: fonts.numBold, fontSize: 64, lineHeight: 64 },
  sub: { fontFamily: fonts.body, fontSize: 17, marginTop: 6 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  bar: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  count: { fontFamily: fonts.numMedium, fontSize: 15, minWidth: 64, textAlign: 'right' },
});
