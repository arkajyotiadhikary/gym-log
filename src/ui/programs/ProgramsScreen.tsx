import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { ProgramListItem } from '@/db/programs';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { Banner, Box, Chip, DashedRule } from '@/ui/flyer';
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
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      <Banner title="Programs" settings />
      <ScrollView contentContainerStyle={styles.content}>
        {programs?.length === 0 ? (
          <Text style={[styles.note, { color: theme.ink }]}>No programs yet. Make one to start logging.</Text>
        ) : null}
        {programs?.map((program) => (
          <Box key={program.id} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${program.name}`}
              onPress={() => open(String(program.id))}
              style={styles.cardMain}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: theme.ink }]}>{program.name}</Text>
                {program.isActive ? <Chip label="Active" color={theme.accent} ink={theme.accentInk} /> : null}
              </View>
              <Text style={[styles.days, { color: theme.muted }]}>
                {program.dayNames.length === 0 ? 'No days yet' : program.dayNames.join(' · ')}
              </Text>
            </Pressable>
            <DashedRule />
            <View style={styles.cardActions}>
              {program.isActive ? null : <QuietButton label="Make active" onPress={() => makeActive(program.id)} />}
              <QuietButton label="Delete" tone="muted" onPress={() => setDeleting(program)} />
            </View>
          </Box>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 12, paddingTop: 16, paddingBottom: 32 },
  note: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
  card: { marginBottom: 16 },
  cardMain: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  name: { fontFamily: fonts.display, fontSize: 20, textTransform: 'uppercase', flexShrink: 1 },
  days: { fontFamily: fonts.body, fontSize: 17, marginTop: 4 },
  cardActions: { flexDirection: 'row', gap: 20, paddingHorizontal: 12 },
});
