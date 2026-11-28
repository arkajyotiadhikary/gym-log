import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatDelta, formatWeight } from '@/logic/delta';
import type { WorkoutSummary } from '@/logic/summary';
import { fonts, useTheme } from '@/ui/theme';

/** What the workout came to: sets done, kilos moved and what beat last time. */
export function SummaryView(props: { summary: WorkoutSummary }) {
  const theme = useTheme();
  const { summary } = props;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
        {summary.dayName} done
      </Text>
      <View style={styles.stats}>
        <Stat value={String(summary.setsDone)} label={summary.setsDone === 1 ? 'set' : 'sets'} />
        <Stat value={summary.totalKg.toLocaleString('en-IN')} label="kg moved" />
      </View>
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>
        Beat last time
      </Text>
      {summary.improvements.length === 0 ? (
        <Text style={[styles.body, { color: theme.muted }]}>
          Same numbers as last time. Tap a weight next session to push it up.
        </Text>
      ) : (
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          {summary.improvements.map((win, index) => (
            <View
              key={win.exerciseId}
              style={[styles.win, index > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
              <Text style={[styles.winName, { color: theme.ink }]}>{win.name}</Text>
              <View style={styles.winNumbers}>
                <Text style={[styles.winValue, { color: theme.ink }]}>
                  {formatWeight(win.best.weightKg)}
                  {win.best.weightKg === 0 ? '' : ' kg'} × {win.best.reps}
                </Text>
                <View style={[styles.deltaPill, { backgroundColor: theme.accentSoft }]}>
                  <Text style={[styles.deltaText, { color: theme.accent }]}>{formatDelta(win.delta)}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
      <Text style={[styles.note, { color: theme.muted }]}>
        Your numbers are saved on this phone. Next time you open {summary.dayName}, it starts from today’s
        weights.
      </Text>
    </ScrollView>
  );
}

function Stat(props: { value: string; label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: theme.ink }]}>{props.value}</Text>
      <Text style={[styles.statLabel, { color: theme.muted }]}>{props.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  title: { fontFamily: fonts.numBold, fontSize: 64, lineHeight: 64, marginTop: 8, marginBottom: 8 },
  stats: { flexDirection: 'row', gap: 32, marginTop: 16, marginBottom: 32 },
  stat: {},
  statValue: { fontFamily: fonts.numSemiBold, fontSize: 40, lineHeight: 42 },
  statLabel: { fontFamily: fonts.body, fontSize: 15 },
  heading: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginBottom: 10 },
  body: { fontFamily: fonts.body, fontSize: 17 },
  card: { borderRadius: 14, overflow: 'hidden' },
  win: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  winName: { fontFamily: fonts.body, fontSize: 17, flexShrink: 1 },
  winNumbers: { flexDirection: 'row', alignItems: 'center' },
  winValue: { fontFamily: fonts.numSemiBold, fontSize: 22 },
  deltaPill: { marginLeft: 10, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  deltaText: { fontFamily: fonts.numSemiBold, fontSize: 14 },
  note: { fontFamily: fonts.body, fontSize: 15, marginTop: 24 },
});
