import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, minTouch, useTheme } from '@/ui/theme';

/** A text-only button for the less important actions of a screen. */
export function QuietButton(props: { label: string; onPress: () => void; tone?: 'accent' | 'muted' }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      style={({ pressed }) => [styles.button, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={[styles.label, { color: props.tone === 'muted' ? theme.muted : theme.accent }]}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 4 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 17 },
});
