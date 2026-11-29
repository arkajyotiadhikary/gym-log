import { Pressable, StyleSheet, View } from 'react-native';

import { CheckIcon } from '@/ui/icons';
import { borderWidth, useTheme } from '@/ui/theme';

const SIZE = 56;

/** The round button that marks a set done. Red with a hard shadow when done. */
export function CheckButton(props: { done: boolean; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: props.done }}
      onPress={props.onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.room, pressed && styles.pressed]}>
      {props.done ? <View style={[styles.button, styles.drop, { backgroundColor: theme.shadow }]} /> : null}
      <View
        style={[
          styles.button,
          props.done
            ? { backgroundColor: theme.accent, borderColor: theme.accent }
            : { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        {props.done ? <CheckIcon size={28} color={theme.accentInk} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  room: { width: SIZE + 3, height: SIZE + 3 },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drop: { position: 'absolute', left: 3, top: 3, borderWidth: 0 },
  pressed: { transform: [{ scale: 0.92 }] },
});
