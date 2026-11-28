import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDb } from '@/db/database';
import { getExerciseProgress } from '@/db/progress';
import { formatWeight } from '@/logic/delta';
import type { ProgressMetric, ProgressPoint } from '@/logic/progress';
import type { ExerciseId, SetNumbers } from '@/logic/types';
import { formatDate } from '@/ui/formatDate';
import { IconButton } from '@/ui/IconButton';
import { BackIcon } from '@/ui/icons';
import { LineChart } from '@/ui/LineChart';
import { fonts, useTheme } from '@/ui/theme';

type Progress = Awaited<ReturnType<typeof getExerciseProgress>>;

function setText(set: SetNumbers): string {
  return set.weightKg === 0 ? `BW × ${set.reps}` : `${formatWeight(set.weightKg)} kg × ${set.reps}`;
}

/** The chart in words, for a screen reader. */
function chartDescription(metric: ProgressMetric, points: readonly ProgressPoint[]): string {
  const what = metric === 'mostReps' ? 'Most reps per session' : 'Heaviest set per session';
  const say = (point: ProgressPoint) =>
    `${point.value}${metric === 'mostReps' ? '' : ' kilos'} on ${formatDate(point.at)}`;
  const first = points[0];
  const last = points[points.length - 1];
  if (first === undefined || last === undefined) return what;
  return points.length === 1 ? `${what}: ${say(first)}` : `${what}, from ${say(first)} to ${say(last)}`;
}

/** One exercise over time: a line chart, then its finished sessions, newest first. */
export function ExerciseProgressScreen(props: { exerciseId: ExerciseId }) {
  const theme = useTheme();
  const router = useRouter();
  const db = useDb();
  const [progress, setProgress] = useState<Progress | 'missing' | null>(null);

  useFocusEffect(
    useCallback(() => {
      let left = false;
      getExerciseProgress(db, props.exerciseId).then(
        (loaded) => {
          if (!left) setProgress(loaded);
        },
        (error: unknown) => {
          console.warn('Loading progress failed', error);
          if (!left) setProgress('missing');
        },
      );
      return () => {
        left = true;
      };
    }, [db, props.exerciseId]),
  );

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/progress'));
  const first = progress === null || progress === 'missing' ? undefined : progress.points[0];
  const last =
    progress === null || progress === 'missing' ? undefined : progress.points[progress.points.length - 1];

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.back}>
          <IconButton label="Back to progress" onPress={leave}>
            <BackIcon size={28} color={theme.ink} />
          </IconButton>
        </View>
        {progress === 'missing' ? (
          <Text style={[styles.note, { color: theme.muted }]}>This exercise is no longer here.</Text>
        ) : null}
        {progress === null || progress === 'missing' ? null : (
          <>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
              {progress.exercise.name}
            </Text>
            {first === undefined || last === undefined ? (
              <Text style={[styles.note, { color: theme.muted }]}>No finished session has this exercise yet.</Text>
            ) : (
              <>
                <Text style={[styles.note, { color: theme.muted }]}>
                  {progress.metric === 'mostReps' ? 'Most reps in a set, per session' : 'Heaviest set per session, in kg'}
                </Text>
                <View style={[styles.chart, { backgroundColor: theme.surface }]}>
                  <LineChart
                    values={progress.points.map((p) => p.value)}
                    formatValue={String}
                    startLabel={formatDate(first.at)}
                    endLabel={formatDate(last.at)}
                    description={chartDescription(progress.metric, progress.points)}
                  />
                </View>
              </>
            )}
            {progress.sessions.length === 0 ? null : (
              <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>
                Past sessions
              </Text>
            )}
            {progress.sessions.map((session) => (
              <View key={session.sessionId} style={[styles.session, { backgroundColor: theme.surface }]}>
                <Text style={[styles.sessionDate, { color: theme.ink }]}>{formatDate(session.finishedAt)}</Text>
                <Text style={[styles.note, { color: theme.muted }]}>
                  {session.dayName} · {session.programName}
                </Text>
                <View style={styles.sets}>
                  {session.sets.map((set, index) => (
                    <Text key={index} style={[styles.set, { color: theme.ink }]}>
                      {setText(set)}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingTop: 8, paddingBottom: 32 },
  back: { marginLeft: -12, marginBottom: 8 },
  title: { fontFamily: fonts.numBold, fontSize: 48, lineHeight: 50, marginBottom: 6 },
  note: { fontFamily: fonts.body, fontSize: 16 },
  chart: { borderRadius: 14, padding: 14, marginTop: 14 },
  heading: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginTop: 28, marginBottom: 10 },
  session: { borderRadius: 14, marginBottom: 12, paddingHorizontal: 16, paddingVertical: 14 },
  sessionDate: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginBottom: 2 },
  sets: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 2, marginTop: 8 },
  set: { fontFamily: fonts.numSemiBold, fontSize: 22 },
});
