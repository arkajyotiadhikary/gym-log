import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A short tick when a set is marked done. Browsers have no haptics, so it does nothing there. */
export function tick(): void {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
