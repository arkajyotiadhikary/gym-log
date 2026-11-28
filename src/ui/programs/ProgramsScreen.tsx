import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ProgramListItem } from '@/db/programs';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { Footer } from '@/ui/Footer';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { QuietButton } from '@/ui/QuietButton';
import { fonts, useTheme } from '@/ui/theme';

import { usePrograms } from './usePrograms';

export function ProgramsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { programs, makeActive, remove } = usePrograms();
  const [deleting, setDeleting] = useState<ProgramListItem | null>(null);

  const open = (programId: string) => router.push({ pathname: '/programs/[programId]', params: { programId } });

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
          Programs
        </Text>
        {programs?.length === 0 ? (
          <Text style={[styles.note, { color: theme.muted }]}>No programs yet. Make one to start logging.</Text>
        ) : null}
        {programs?.map((program) => (
          <View key={program.id} style={[styles.card, { backgroundColor: theme.surface }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${program.name}`}
              onPress={() => open(String(program.id))}
              style={styles.cardMain}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: theme.ink }]}>{program.name}</Text>
                {program.isActive ? (
                  <View style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
                    <Text style={[styles.tagText, { color: theme.accent }]}>Active</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.days, { color: theme.muted }]}>
                {program.dayNames.length === 0 ? 'No days yet' : program.dayNames.join(' · ')}
              </Text>
            </Pressable>
            <View style={[styles.cardActions, { borderTopColor: theme.line }]}>
              {program.isActive ? null : <QuietButton label="Make active" onPress={() => makeActive(program.id)} />}
              <QuietButton label="Delete" tone="muted" onPress={() => setDeleting(program)} />
            </View>
          </View>
        ))}
      </ScrollView>
      <Footer>
        <PrimaryButton label="New program" onPress={() => open('new')} />
      </Footer>
      {deleting === null ? null : (
        <ConfirmSheet
          title={`Delete ${deleting.name}?`}
          note="Workouts you already logged stay in Progress."
          actionLabel="Delete program"
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            remove(deleting.id);
            setDeleting(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  title: { fontFamily: fonts.numBold, fontSize: 64, lineHeight: 64, marginBottom: 24 },
  note: { fontFamily: fonts.body, fontSize: 17 },
  card: { borderRadius: 14, marginBottom: 16, overflow: 'hidden' },
  cardMain: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 22, flexShrink: 1 },
  days: { fontFamily: fonts.body, fontSize: 17, marginTop: 4 },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  tagText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  cardActions: { flexDirection: 'row', gap: 20, borderTopWidth: 1, paddingHorizontal: 12 },
});
