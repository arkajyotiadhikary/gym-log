import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
import { IconButton } from '@/ui/IconButton';
import { BackIcon } from '@/ui/icons';
import { QuietButton } from '@/ui/QuietButton';
import { fonts, useTheme } from '@/ui/theme';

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
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
      {/* Keeps the day name being typed above the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.back}>
            <IconButton label="Back to programs" onPress={leave}>
              <BackIcon size={28} color={theme.ink} />
            </IconButton>
          </View>
          {state.kind === 'missing' ? (
            <Text style={[styles.note, { color: theme.muted }]}>This program is no longer here.</Text>
          ) : null}
          {state.kind === 'ready' ? (
            <>
              <Text style={[styles.label, { color: theme.muted }]}>Program name</Text>
              <TextInput
                accessibilityLabel="Program name"
                value={state.draft.name}
                onChangeText={(name) => edit((d) => renameProgram(d, name))}
                placeholder={DEFAULT_PROGRAM_NAME}
                placeholderTextColor={theme.muted}
                style={[styles.programName, { color: theme.ink, backgroundColor: theme.surface }]}
              />
              <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>
                Days
              </Text>
              {state.draft.days.map((day, index) => (
                <DayCard
                  // A new day has no id yet, so its place in the list has to identify it.
                  key={day.id ?? `new-${index}`}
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
        </ScrollView>
      </KeyboardAvoidingView>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingTop: 8, paddingBottom: 32 },
  back: { marginLeft: -12, marginBottom: 8 },
  label: { fontFamily: fonts.body, fontSize: 15, marginBottom: 6 },
  programName: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 24,
    minHeight: 60,
    borderRadius: 14,
    paddingHorizontal: 16,
  },
  heading: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginTop: 28, marginBottom: 10 },
  note: { fontFamily: fonts.body, fontSize: 15, marginTop: 16 },
});
