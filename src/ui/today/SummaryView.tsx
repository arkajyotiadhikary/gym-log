import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';

import { deltaParts, formatDelta, formatWeight } from '@/logic/delta';
import { posterSize } from '@/logic/posterSize';
import type { WorkoutSummary } from '@/logic/summary';
import { Box, Burst, DashedRule, POSTER_ROOM, PosterText, SectionHeading } from '@/ui/flyer';
import { borderWidth, fonts, useTheme } from '@/ui/theme';

const RAYS = 18;

/** Sun rays from a point a little below the middle, drawn over the yellow hero. */
function SunRays(props: { color: string }) {
  const rays = [];
  for (let i = 0; i < RAYS; i++) {
    const a = (2 * Math.PI * i) / RAYS;
    const b = a + Math.PI / RAYS;
    const point = (angle: number) => `${(50 + 150 * Math.cos(angle)).toFixed(1)},${(60 + 150 * Math.sin(angle)).toFixed(1)}`;
    rays.push(<Polygon key={i} points={`50,60 ${point(a)} ${point(b)}`} fill={props.color} />);
  }
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" pointerEvents="none">
      {rays}
    </Svg>
  );
}

/** What the workout came to: sets done, kilos moved and what beat last time. */
export function SummaryView(props: { summary: WorkoutSummary }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { summary } = props;
  const [width, setWidth] = useState(0);
  const size = posterSize(summary.dayName, 46, width - POSTER_ROOM);
  return (
    <ScrollView>
      <View style={[styles.hero, { backgroundColor: theme.highlight, paddingTop: insets.top + 18 }]}>
        <SunRays color="rgba(230,0,18,0.18)" />
        <View style={styles.kicker}>
          <Text style={[styles.kickerText, { color: theme.highlight }]}>Workout complete</Text>
        </View>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={`${summary.dayName} done`}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={styles.titles}>
          <PosterText size={size} color="#FFFFFF" outline="#111111" shadow={theme.accent} style={[styles.center, styles.upper]}>
            {summary.dayName}
          </PosterText>
          <PosterText size={size} color={theme.accent} outline="#111111" shadow="#111111" style={styles.center}>
            DONE!
          </PosterText>
        </View>
      </View>

      <View style={styles.content}>
        <Box shadow={false} innerStyle={styles.stats}>
          <Stat value={String(summary.setsDone)} label={summary.setsDone === 1 ? 'set' : 'sets'} />
          <View style={[styles.statRule, { backgroundColor: theme.border }]} />
          <Stat value={summary.totalKg.toLocaleString('en-IN')} label="kg moved" />
        </Box>

        <SectionHeading>Beat last time</SectionHeading>
        {summary.improvements.length === 0 ? (
          <Text style={[styles.body, { color: theme.ink }]}>
            Same numbers as last time. Tap a weight next session to push it up.
          </Text>
        ) : (
          <Box>
            {summary.improvements.map((win, index) => {
              const parts = deltaParts(win.delta);
              return (
                <Fragment key={win.exerciseId}>
                  {index > 0 ? <DashedRule /> : null}
                  <View style={styles.win}>
                    <View style={styles.winText}>
                      <Text style={[styles.winName, { color: theme.ink }]}>{win.name}</Text>
                      <Text style={[styles.winValue, { color: theme.ink }]}>
                        {formatWeight(win.best.weightKg)}
                        {win.best.weightKg === 0 ? '' : ' kg'} × {win.best.reps}
                      </Text>
                    </View>
                    <Burst size={74} color={theme.accent} rotate={-8} label={formatDelta(win.delta)}>
                      <Text style={[styles.stampSmall, { color: theme.accentInk }]}>UP</Text>
                      <Text style={[styles.stampBig, { color: theme.accentInk }]}>{parts.amount}</Text>
                      <Text style={[styles.stampSmall, { color: theme.accentInk }]}>{parts.unit}</Text>
                    </Burst>
                  </View>
                </Fragment>
              );
            })}
          </Box>
        )}
        <Text style={[styles.note, { color: theme.muted }]}>
          Your numbers are saved on this phone. Next time you open {summary.dayName}, it starts from today’s
          weights.
        </Text>
      </View>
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
  hero: { alignItems: 'center', paddingBottom: 26, paddingHorizontal: 16, overflow: 'hidden' },
  kicker: { backgroundColor: '#111111', paddingHorizontal: 10, paddingVertical: 3 },
  kickerText: { fontFamily: fonts.bodySemiBold, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase' },
  titles: { marginTop: 12, alignSelf: 'stretch', alignItems: 'center' },
  center: { textAlign: 'center' },
  upper: { textTransform: 'uppercase' },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 16, paddingBottom: 32 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, paddingHorizontal: 12, paddingVertical: 10 },
  statRule: { width: borderWidth },
  statValue: { fontFamily: fonts.numBold, fontSize: 42, lineHeight: 44 },
  statLabel: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
  win: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingLeft: 12, paddingRight: 6, paddingVertical: 4, gap: 10 },
  winText: { flex: 1 },
  winName: { fontFamily: fonts.bodySemiBold, fontSize: 16 },
  winValue: { fontFamily: fonts.numBold, fontSize: 24 },
  stampSmall: { fontFamily: fonts.numBold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', lineHeight: 12 },
  stampBig: { fontFamily: fonts.display, fontSize: 17, lineHeight: 21 },
  note: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 18 },
});
