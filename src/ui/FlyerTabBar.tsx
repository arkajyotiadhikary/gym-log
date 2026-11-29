import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useTheme } from '@/ui/theme';

const BAR_HEIGHT = 58;

/**
 * The black tab bar at the bottom. The red block under the current tab follows the finger while
 * the user swipes between tabs.
 */
export function FlyerTabBar({ state, descriptors, emitter, navigateToTab, position }: MaterialTopTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const itemWidth = width / count;
  const indexes = state.routes.map((_, index) => index);
  const translateX =
    count > 1 ? position.interpolate({ inputRange: indexes, outputRange: indexes.map((i) => i * itemWidth) }) : 0;

  return (
    <View
      role="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.bar, { backgroundColor: theme.bar, paddingBottom: insets.bottom }]}>
      {width === 0 ? null : (
        <Animated.View
          style={[styles.block, { width: itemWidth, backgroundColor: theme.accent, transform: [{ translateX }] }]}
        />
      )}
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = descriptors[route.key]?.options.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            role="tab"
            aria-selected={focused}
            accessibilityLabel={label}
            onPress={() => {
              // Emitted even on the current tab: a stack inside it goes back to its first screen.
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={styles.item}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color: theme.accentInk }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
  block: { position: 'absolute', top: 0, left: 0, height: BAR_HEIGHT },
  item: { flex: 1, height: BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  label: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 0.3, textTransform: 'uppercase' },
});
