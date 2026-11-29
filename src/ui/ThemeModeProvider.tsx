import Storage from 'expo-sqlite/kv-store';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';

import { parseThemeMode, type ThemeMode } from '@/logic/themeMode';
import { ThemeModeContext } from '@/ui/theme';

const KEY = 'themeMode';

/** Tells the phone too, so its own parts (keyboard, pickers) match. The web has no such switch. */
function applyToPhone(mode: ThemeMode) {
  if (Platform.OS === 'web') return;
  Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
}

/**
 * Loads the saved theme choice, then renders the app. Renders nothing until it is loaded so the
 * first frame is already in the right colours.
 */
export function ThemeModeProvider(props: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode | null>(null);

  useEffect(() => {
    let alive = true;
    Storage.getItemAsync(KEY)
      .catch(() => null)
      .then((saved) => {
        if (!alive) return;
        const loaded = parseThemeMode(saved);
        applyToPhone(loaded);
        setModeState(loaded);
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      mode: mode ?? 'system',
      setMode: (next: ThemeMode) => {
        applyToPhone(next);
        setModeState(next);
        // A failed save only means the choice is forgotten on the next launch.
        Storage.setItemAsync(KEY, next).catch(() => {});
      },
    }),
    [mode],
  );

  if (mode === null) return null;
  return <ThemeModeContext.Provider value={value}>{props.children}</ThemeModeContext.Provider>;
}
