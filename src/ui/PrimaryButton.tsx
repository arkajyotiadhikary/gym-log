import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, useTheme } from '@/ui/theme';

/** The one filled, accent-coloured button of a screen or sheet. */
export function PrimaryButton(props: { label: string; onPress: () => void; disabled?: boolean }) {
  const theme = useTheme();
  const disabled = props.disabled === true;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.accent, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
      ]}>
      <Text style={[styles.label, { color: theme.accentInk }]}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 18 },
});
