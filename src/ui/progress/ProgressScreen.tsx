import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDb } from '@/db/database';
import { listProgress, type ProgressListItem } from '@/db/progress';
import { formatDate } from '@/ui/formatDate';
import { fonts, useTheme } from '@/ui/theme';

/** Every exercise that has a finished session. Tapping one opens its chart. */
export function ProgressScreen() {
  const theme = useTheme();
  const router = useRouter();
  const db = useDb();
  const [items, setItems] = useState<readonly ProgressListItem[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let left = false;
      void listProgress(db).then((loaded) => {
        if (!left) setItems(loaded);
      });
      return () => {
        left = true;
      };
    }, [db]),
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: theme.ground }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
          Progress
        </Text>
        {items?.length === 0 ? (
          <Text style={[styles.note, { color: theme.muted }]}>
            Finish a workout and its exercises show up here.
          </Text>
        ) : null}
        {items?.map((item) => (
          <Pressable
            key={item.exerciseId}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/progress/[exerciseId]', params: { exerciseId: String(item.exerciseId) } })
            }
            style={({ pressed }) => [styles.card, { backgroundColor: theme.surface, opacity: pressed ? 0.7 : 1 }]}>
            <Text style={[styles.name, { color: theme.ink }]}>{item.name}</Text>
            <Text style={[styles.note, { color: theme.muted }]}>
              {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'} · last on{' '}
              {formatDate(item.lastDoneAt)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  title: { fontFamily: fonts.numBold, fontSize: 64, lineHeight: 64, marginBottom: 24 },
  card: { borderRadius: 14, marginBottom: 12, paddingHorizontal: 16, paddingVertical: 14, minHeight: 64 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 20, marginBottom: 2 },
  note: { fontFamily: fonts.body, fontSize: 16 },
});
