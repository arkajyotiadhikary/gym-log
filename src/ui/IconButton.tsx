import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { minTouch } from '@/ui/theme';

/** A button that shows only an icon. The label is what a screen reader says. */
export function IconButton(props: { label: string; onPress: () => void; disabled?: boolean; children: ReactNode }) {
  const disabled = props.disabled === true;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={props.onPress}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}>
      {props.children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
});
