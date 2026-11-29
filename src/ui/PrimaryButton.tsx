import { Pressable, StyleSheet, Text, View } from 'react-native';

import { borderWidth, fonts, useTheme } from '@/ui/theme';

const DROP = 5;

/** The one big red button of a screen or sheet, with a hard shadow that it presses down into. */
export function PrimaryButton(props: { label: string; onPress: () => void; disabled?: boolean }) {
  const theme = useTheme();
  const disabled = props.disabled === true;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={props.onPress}
      style={[styles.room, { opacity: disabled ? 0.4 : 1 }]}>
      {({ pressed }) => (
        <>
          <View style={[styles.drop, { backgroundColor: '#111111' }]} />
          <View
            style={[
              styles.button,
              { backgroundColor: theme.accent, transform: [{ translateY: pressed ? DROP - 1 : 0 }] },
            ]}>
            <Text style={[styles.label, { color: theme.accentInk }]}>{props.label}</Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  room: { marginBottom: DROP },
  drop: { position: 'absolute', left: 0, right: 0, top: DROP, bottom: -DROP },
  button: {
    minHeight: 58,
    borderWidth,
    borderColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  label: { fontFamily: fonts.display, fontSize: 19, letterSpacing: 0.4, textAlign: 'center', textTransform: 'uppercase' },
});
