import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  addDay,
  DEFAULT_PROGRAM_NAME,
  defaultDayName,
  moveDay,
  removeDay,
  renameDay,
  renameProgram,
} from '@/logic/programDraft';
import type { ProgramId } from '@/logic/types';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { IconButton } from '@/ui/IconButton';
import { BackIcon } from '@/ui/icons';
import { QuietButton } from '@/ui/QuietButton';
import { fonts, useTheme } from '@/ui/theme';

import { DayCard } from './DayCard';
import { useProgramEditor } from './useProgramEditor';

/** Edits one program: its name and its days. programId null makes a new program. */
export function ProgramEditorScreen(props: { programId: ProgramId | null }) {
  const theme = useTheme();
  const router = useRouter();
  const { state, edit } = useProgramEditor(props.programId);
  const [removing, setRemoving] = useState<number | null>(null);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/programs'));
  const removingDay = state.kind === 'ready' && removing !== null ? state.draft.days[removing] : undefined;

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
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
                isFirst={index === 0}
                isLast={index === state.draft.days.length - 1}
                onRename={(name) => edit((d) => renameDay(d, index, name))}
                onMove={(by) => edit((d) => moveDay(d, index, by))}
                onRemove={() => setRemoving(index)}
              />
            ))}
            <QuietButton label="Add day" onPress={() => edit(addDay)} />
            <Text style={[styles.note, { color: theme.muted }]}>Changes are saved when you leave this screen.</Text>
          </>
        ) : null}
      </ScrollView>
      {removing === null || removingDay === undefined ? null : (
        <ConfirmSheet
          title={`Remove ${removingDay.name.trim() === '' ? defaultDayName(removing) : removingDay.name}?`}
          note="Workouts you already logged on this day stay in Progress."
          actionLabel="Remove day"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            edit((d) => removeDay(d, removing));
            setRemoving(null);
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
