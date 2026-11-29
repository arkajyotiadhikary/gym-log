/** Which colours the app uses: follow the phone, or always light, or always dark. */
export type ThemeMode = 'system' | 'light' | 'dark';

export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

/** Reads a saved choice. Anything unknown, or nothing saved yet, means follow the phone. */
export function parseThemeMode(saved: string | null | undefined): ThemeMode {
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

/** The colours to show for a choice, given what the phone is set to right now. */
export function resolveScheme(mode: ThemeMode, phone: string | null | undefined): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  return phone === 'dark' ? 'dark' : 'light';
}
