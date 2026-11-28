import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, useTheme } from '@/ui/theme';

/** A screen that has only a title and one line to say: an empty state or a bad link. */
export function MessageScreen(props: { title: string; note: string }) {
  const theme = useTheme();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.ground }]}>
      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.ink }]}>{props.title}</Text>
        <Text style={[styles.note, { color: theme.muted }]}>{props.note}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { paddingHorizontal: 20, paddingTop: 24 },
  title: { fontFamily: fonts.numBold, fontSize: 64, lineHeight: 64 },
  note: { fontFamily: fonts.body, fontSize: 17, marginTop: 6 },
});
