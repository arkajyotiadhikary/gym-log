import { StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/ui/flyer';
import { fonts, useTheme } from '@/ui/theme';

/** A screen that has only a title and one line to say: an empty state or a bad link. */
export function MessageScreen(props: { title: string; note: string; settings?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      <Banner title={props.title} settings={props.settings} />
      <View style={styles.body}>
        <Text style={[styles.note, { color: theme.ink }]}>{props.note}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20 },
  note: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
});
