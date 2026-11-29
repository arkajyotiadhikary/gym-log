import { TopTabs } from 'expo-router/js-top-tabs';

import { FlyerTabBar } from '@/ui/FlyerTabBar';
import { useTheme } from '@/ui/theme';

/** Today, Programs and Progress. Tap a tab, or swipe left and right to move between them. */
export default function TabsLayout() {
  const theme = useTheme();
  return (
    <TopTabs
      tabBarPosition="bottom"
      tabBar={(props) => <FlyerTabBar {...props} />}
      screenOptions={{ sceneStyle: { backgroundColor: theme.ground } }}>
      <TopTabs.Screen name="index" options={{ title: 'Today' }} />
      <TopTabs.Screen name="programs" options={{ title: 'Programs' }} />
      <TopTabs.Screen name="progress" options={{ title: 'Progress' }} />
    </TopTabs>
  );
}
