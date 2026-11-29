import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { borderWidth, useTheme } from '@/ui/theme';

/** The bar that keeps a screen's main button above the tabs. */
export function Footer(props: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.footer, { backgroundColor: theme.ground, borderTopColor: theme.border }]}>
      <View style={styles.inner}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { borderTopWidth: borderWidth, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  inner: { width: '100%', maxWidth: 480, alignSelf: 'center' },
});
