import { Pressable, StyleSheet } from 'react-native';

import { CheckIcon } from '@/ui/icons';
import { minTouch, useTheme } from '@/ui/theme';

/** The round button that marks a set done. Filled with the accent colour when done. */
export function CheckButton(props: { done: boolean; label: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: props.done, disabled: props.onPress === undefined }}
      disabled={props.onPress === undefined}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.button,
        { borderColor: props.done ? theme.accent : theme.line },
        props.done && { backgroundColor: theme.accent },
        pressed && styles.pressed,
      ]}>
      {props.done ? <CheckIcon size={22} color={theme.accentInk} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: minTouch,
    height: minTouch,
    borderRadius: minTouch / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.92 }] },
});
