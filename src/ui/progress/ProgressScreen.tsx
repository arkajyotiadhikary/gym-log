import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useDb } from '@/db/database';
import { listProgress, type ProgressListItem } from '@/db/progress';
import { Banner, Box } from '@/ui/flyer';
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
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      <Banner title="Progress" settings />
      <ScrollView contentContainerStyle={styles.content}>
        {items?.length === 0 ? (
          <Text style={[styles.note, { color: theme.ink }]}>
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
            style={({ pressed }) => [styles.card, { opacity: pressed ? 0.7 : 1 }]}>
            <Box innerStyle={styles.cardInner}>
              <Text style={[styles.name, { color: theme.ink }]}>{item.name}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>
                {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'} · last on{' '}
                {formatDate(item.lastDoneAt)}
              </Text>
            </Box>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 12, paddingTop: 16, paddingBottom: 32 },
  card: { marginBottom: 14 },
  cardInner: { paddingHorizontal: 14, paddingVertical: 12, minHeight: 64 },
  name: { fontFamily: fonts.display, fontSize: 18, textTransform: 'uppercase', marginBottom: 2 },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
});
