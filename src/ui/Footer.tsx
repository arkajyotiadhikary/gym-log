import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/ui/theme';

/** The bar that keeps a screen's main button above the tabs. */
export function Footer(props: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.footer, { backgroundColor: theme.ground, borderTopColor: theme.line }]}>
      <View style={styles.inner}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  inner: { width: '100%', maxWidth: 480, alignSelf: 'center' },
});
