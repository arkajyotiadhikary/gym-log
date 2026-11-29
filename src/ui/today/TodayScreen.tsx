import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { biggestDelta, deltaParts } from '@/logic/delta';
import type { TodayExercise, TodayRow, TodayView } from '@/logic/today';
import { Footer } from '@/ui/Footer';
import { Banner, Box, Burst, Chip, StatusBarCover, Stripes } from '@/ui/flyer';
import { ChevronDownIcon } from '@/ui/icons';
import { MessageScreen } from '@/ui/MessageScreen';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { borderWidth, fonts, minTouch, useTheme } from '@/ui/theme';
import { ExerciseInfoSheet } from '@/ui/cat/ExerciseInfoSheet';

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
  const [showingInfo, setShowingInfo] = useState<string | null>(null);

  if (state.kind === 'loading') return <View style={[styles.screen, { backgroundColor: theme.ground }]} />;
  if (state.kind === 'noActiveProgram') {
    return <MessageScreen title="Today" settings note="No program is active. Pick one in Programs." />;
  }
  if (state.kind === 'noDays') {
    return <MessageScreen title="Today" settings note={`${state.programName} has no days yet. Add one in Programs.`} />;
  }
  if (state.kind === 'summary') {
    const { nextDay } = state.summary;
    return (
      <View style={[styles.screen, { backgroundColor: theme.ground }]}>
        <SummaryView summary={state.summary} />
        <StatusBarCover color={theme.highlight} />
        <Footer>
          <PrimaryButton label={nextDay === null ? 'Done' : `Start ${nextDay.name}`} onPress={actions.startNext} />
        </Footer>
      </View>
    );
  }

  const { view } = state;
  return (
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView>
        <Header view={view} onPickDay={() => setPickingDay(true)} />
        <View style={styles.content}>
          <ProgressBox done={view.progress.done} total={view.progress.total} />
        {view.exercises.length === 0 ? (
          <Text style={[styles.empty, { color: theme.ink }]}>No exercises on this day. Add some in Programs, or move on to the next day.</Text>
        ) : (
          view.exercises.map((exercise, index) => (
            <ExerciseCard
              key={exercise.exerciseId}
              exercise={exercise}
              number={index + 1}
              onToggle={(row) => actions.toggle(exercise, row)}
              onEdit={(row, setNumber) => setEditing({ exercise, row, setNumber })}
              onAddSet={() => actions.addSet(exercise)}
              onShowInfo={() => setShowingInfo(exercise.name)}
            />
          ))
        )}
        </View>
      </ScrollView>
      <StatusBarCover color={theme.accent} />
      <Footer>
        <PrimaryButton label={view.exercises.length === 0 ? 'Next day' : 'Finish workout'} onPress={actions.finish} />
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
      {showingInfo === null ? null : <ExerciseInfoSheet name={showingInfo} onClose={() => setShowingInfo(null)} />}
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
    </View>
  );
}

/** "SAT 28 NOV" */
function shortDate(at: Date): string {
  return at
    .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(',', '')
    .toUpperCase();
}

/** The red banner: date, day number, day name, program, a change-day button and a starburst for the best gain. */
function Header(props: { view: TodayView; onPickDay: () => void }) {
  const theme = useTheme();
  const { view } = props;
  const { done, total } = view.progress;
  const best = biggestDelta(view.exercises.flatMap((e) => e.rows.filter((r) => r.done).map((r) => r.delta)));
  const parts = best === null ? null : deltaParts(best);
  const left = total - done;
  return (
    <>
      <Banner
        title={view.dayName}
        settings
        above={
          <View style={styles.meta}>
            <Text style={[styles.date, { color: theme.accentInk }]}>{shortDate(new Date())}</Text>
            {view.dayNumber === null ? null : (
              <Chip label={`Day ${view.dayNumber} of ${view.dayCount}`} color={theme.highlight} ink={theme.highlightInk} />
            )}
          </View>
        }
        below={
          <>
            <Text style={[styles.program, { color: theme.accentInk }]}>{view.programName}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${view.dayName} day, change day`}
              onPress={props.onPickDay}
              hitSlop={4}
              style={({ pressed }) => [styles.change, { opacity: pressed ? 0.7 : 1 }]}>
              <Text style={[styles.changeText, { color: theme.highlight }]}>Change day</Text>
              <ChevronDownIcon size={18} color={theme.highlight} />
            </Pressable>
          </>
        }
        corner={
          parts === null ? undefined : (
            <Burst size={96} color={theme.highlight} label={`Up ${parts.amount} ${parts.unit} on last time`}>
              <Text style={[styles.burstSmall, { color: theme.highlightInk }]}>UP</Text>
              <Text style={[styles.burstBig, { color: theme.accent }]}>{parts.amount}</Text>
              <Text style={[styles.burstSmall, { color: theme.highlightInk }]}>{parts.unit}</Text>
            </Burst>
          )
        }
      />
      <View style={[styles.ticker, { backgroundColor: theme.bar }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tickerText, { color: theme.barInk }]}>
          {`★ ${view.exercises.length} ${view.exercises.length === 1 ? 'exercise' : 'exercises'}  ★ ${
            left === 0 ? 'All sets done' : `${left} ${left === 1 ? 'set' : 'sets'} to go`
          }  ★ ${left === 0 ? 'Finish it!' : 'Keep going!'}`}
        </Text>
      </View>
    </>
  );
}

/** "Sets done 4 / 15" over a striped bar that fills with red. */
function ProgressBox(props: { done: number; total: number }) {
  const theme = useTheme();
  const { done, total } = props;
  return (
    <Box shadow={false} style={styles.progressBox} innerStyle={styles.progressInner}>
      <View style={styles.progressTop}>
        <Text style={[styles.progressLabel, { color: theme.ink }]}>Sets done</Text>
        <Text style={[styles.count, { color: theme.ink }]}>
          <Text style={{ color: theme.accent }}>{done}</Text> / {total}
        </Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Sets done"
        accessibilityValue={{ min: 0, max: total, now: done }}
        style={[styles.track, { borderColor: theme.border }]}>
        <Stripes color={theme.pattern} width={5} />
        <View style={[styles.fill, { backgroundColor: theme.accent, width: `${total === 0 ? 0 : (done / total) * 100}%` }]} />
      </View>
    </Box>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 32 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { fontFamily: fonts.bodySemiBold, fontSize: 12, letterSpacing: 1 },
  program: { fontFamily: fonts.bodySemiBold, fontSize: 15, marginTop: 2, marginRight: 100 },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 10,
    minHeight: minTouch - 8,
    paddingHorizontal: 10,
    backgroundColor: '#111111',
  },
  changeText: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 0.4, textTransform: 'uppercase' },
  burstSmall: { fontFamily: fonts.numBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', lineHeight: 13 },
  burstBig: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30 },
  ticker: { paddingHorizontal: 12, paddingVertical: 7 },
  tickerText: { fontFamily: fonts.display, fontSize: 11, textTransform: 'uppercase', textAlign: 'center' },
  progressBox: { marginBottom: 16 },
  progressInner: { paddingHorizontal: 10, paddingVertical: 8 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  progressLabel: { fontFamily: fonts.display, fontSize: 14, textTransform: 'uppercase' },
  count: { fontFamily: fonts.numBold, fontSize: 24 },
  track: { height: 16, borderWidth: borderWidth - 1, marginTop: 6, overflow: 'hidden' },
  fill: { height: '100%' },
  empty: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
});
