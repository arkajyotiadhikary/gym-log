import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useTheme } from '@/ui/theme';

/** A panel at the bottom of the screen. Tapping outside it, or the back button, closes it. */
export function Sheet(props: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={props.visible} transparent animationType="fade" onRequestClose={props.onClose}>
      {/* Keeps a sheet with a text field above the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable
          accessibilityLabel="Close"
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]}
          onPress={props.onClose}
        />
        <View style={[styles.sheet, { backgroundColor: theme.surface, paddingBottom: 20 + insets.bottom }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            {props.title}
          </Text>
          {props.children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 480, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 18, marginBottom: 18 },
});
