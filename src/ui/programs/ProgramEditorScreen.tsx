import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  addDay,
  addExerciseToDay,
  DEFAULT_PROGRAM_NAME,
  defaultDayName,
  moveDay,
  moveExerciseInDay,
  newDayExercise,
  removeDay,
  removeExerciseFromDay,
  renameDay,
  renameProgram,
  updateExerciseInDay,
} from '@/logic/programDraft';
import type { ExerciseId, ProgramId } from '@/logic/types';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { Banner, Box, SectionHeading, StatusBarCover } from '@/ui/flyer';
import { IconButton } from '@/ui/IconButton';
import { BackIcon } from '@/ui/icons';
import { QuietButton } from '@/ui/QuietButton';
import { fonts, minTouch, useTheme } from '@/ui/theme';

import { DayCard } from './DayCard';
import { ExercisePickerSheet } from './ExercisePickerSheet';
import { ExerciseTargetSheet } from './ExerciseTargetSheet';
import { useProgramEditor } from './useProgramEditor';

/** Edits one program: its name, its days and the exercises in each day. programId null makes a new program. */
export function ProgramEditorScreen(props: { programId: ProgramId | null }) {
  const theme = useTheme();
  const router = useRouter();
  const { state, edit, exerciseActions } = useProgramEditor(props.programId);
  // Each holds the index of the day a sheet is open for.
  const [removing, setRemoving] = useState<number | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const [targeting, setTargeting] = useState<{ dayIndex: number; exerciseId: ExerciseId } | null>(null);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/programs'));
  const days = state.kind === 'ready' ? state.draft.days : [];
  const exercises = state.kind === 'ready' ? state.exercises : [];
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const dayName = (index: number) => {
    const name = days[index]?.name.trim() ?? '';
    return name === '' ? defaultDayName(index) : name;
  };
  const removingDay = removing === null ? undefined : days[removing];
  const pickingDay = picking === null ? undefined : days[picking];
  const target =
    targeting === null ? undefined : days[targeting.dayIndex]?.exercises.find((e) => e.exerciseId === targeting.exerciseId);

  return (
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      {/* Keeps the day name being typed above the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Banner
            title={props.programId === null ? 'New program' : 'Edit program'}
            titleSize={40}
            above={
              <View style={styles.back}>
                <IconButton label="Back to programs" onPress={leave}>
                  <BackIcon size={28} color={theme.highlight} />
                </IconButton>
              </View>
            }
          />
          <View style={styles.content}>
          {state.kind === 'missing' ? (
            <Text style={[styles.note, { color: theme.ink }]}>This program is no longer here.</Text>
          ) : null}
          {state.kind === 'ready' ? (
            <>
              <Text style={[styles.label, { color: theme.muted }]}>Program name</Text>
              <Box shadow={false}>
                <TextInput
                  accessibilityLabel="Program name"
                  value={state.draft.name}
                  onChangeText={(name) => edit((d) => renameProgram(d, name))}
                  placeholder={DEFAULT_PROGRAM_NAME}
                  placeholderTextColor={theme.muted}
                  style={[styles.programName, { color: theme.ink }]}
                />
              </Box>
              <View style={styles.heading}>
                <SectionHeading>Days</SectionHeading>
              </View>
              {state.draft.days.map((day, index) => (
                <DayCard
                  // Every field of a day comes from the draft, so its place in the list is a safe key.
                  key={index}
                  day={day}
                  placeholder={defaultDayName(index)}
                  exerciseNames={byId}
                  isFirst={index === 0}
                  isLast={index === state.draft.days.length - 1}
                  onRename={(name) => edit((d) => renameDay(d, index, name))}
                  onMove={(by) => edit((d) => moveDay(d, index, by))}
                  onRemove={() => setRemoving(index)}
                  onAddExercise={() => setPicking(index)}
                  onEditExercise={(exerciseId) => setTargeting({ dayIndex: index, exerciseId })}
                  onMoveExercise={(exerciseIndex, by) => edit((d) => moveExerciseInDay(d, index, exerciseIndex, by))}
                />
              ))}
              <QuietButton label="Add day" onPress={() => edit(addDay)} />
              <Text style={[styles.note, { color: theme.muted }]}>Changes are saved when you leave this screen.</Text>
            </>
          ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <StatusBarCover color={theme.accent} />
      {removing === null || removingDay === undefined ? null : (
        <ConfirmSheet
          title={`Remove ${dayName(removing)}?`}
          note="Workouts you already logged on this day stay in Progress."
          actionLabel="Remove day"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            edit((d) => removeDay(d, removing));
            setRemoving(null);
          }}
        />
      )}
      {picking === null || pickingDay === undefined ? null : (
        <ExercisePickerSheet
          dayName={dayName(picking)}
          exercises={exercises.filter((e) => !e.archived)}
          inDay={new Set(pickingDay.exercises.map((e) => e.exerciseId))}
          actions={exerciseActions}
          onClose={() => setPicking(null)}
          onPick={(exercise) => {
            edit((d) => addExerciseToDay(d, picking, newDayExercise(exercise)));
            setPicking(null);
          }}
        />
      )}
      {targeting === null || target === undefined ? null : (
        <ExerciseTargetSheet
          title={`${byId.get(targeting.exerciseId)?.name ?? 'Exercise'} in ${dayName(targeting.dayIndex)}`}
          initial={target}
          onClose={() => setTargeting(null)}
          onSave={(targets) => {
            edit((d) => updateExerciseInDay(d, targeting.dayIndex, targeting.exerciseId, targets));
            setTargeting(null);
          }}
          onRemove={() => {
            edit((d) => removeExerciseFromDay(d, targeting.dayIndex, targeting.exerciseId));
            setTargeting(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 12, paddingTop: 16, paddingBottom: 32 },
  back: { marginLeft: -12, marginTop: -8 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  programName: { fontFamily: fonts.display, fontSize: 20, minHeight: minTouch + 12, paddingHorizontal: 14 },
  heading: { marginTop: 20 },
  note: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 16 },
});
