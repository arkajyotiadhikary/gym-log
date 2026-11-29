import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { resolveScheme, type ThemeMode } from '@/logic/themeMode';

/** Colour tokens, taken from docs/2026-11-28-japanese-redesign/flyer-mockup.html. */
export type Theme = {
  /** Page background. */
  ground: string;
  /** Inside of boxes and sheets. */
  surface: string;
  ink: string;
  muted: string;
  /** Dashed lines between rows. */
  line: string;
  /** Thick box borders. Black in light mode, yellow in dark mode. */
  border: string;
  /** The hard shadow under boxes and buttons. */
  shadow: string;
  /** The flyer red: main buttons, done checks, badges. */
  accent: string;
  accentInk: string;
  /** The flyer yellow: box headers, starbursts, big titles. */
  highlight: string;
  highlightInk: string;
  /** The black strip under the hero and the tab bar. */
  bar: string;
  barInk: string;
  /** Halftone dots and stripes laid over a colour. */
  pattern: string;
  /** Links and quiet actions. */
  link: string;
  scrim: string;
  /** The status bar text over the red hero. */
  statusBar: 'light' | 'dark';
};

export const lightTheme: Theme = {
  ground: '#FFF7D6',
  surface: '#FFFFFF',
  ink: '#111111',
  muted: '#4A4A4A',
  line: '#9A9384',
  border: '#111111',
  shadow: '#111111',
  accent: '#E60012',
  accentInk: '#FFFFFF',
  highlight: '#FFE100',
  highlightInk: '#111111',
  bar: '#111111',
  barInk: '#FFE100',
  pattern: 'rgba(230,0,18,0.16)',
  link: '#0057B8',
  scrim: 'rgba(17,17,17,0.55)',
  statusBar: 'light',
};

export const darkTheme: Theme = {
  ground: '#121212',
  surface: '#1E1E1E',
  ink: '#FFF6E0',
  muted: '#C8C1B0',
  line: '#5A5546',
  border: '#FFE100',
  shadow: '#000000',
  accent: '#FF2D3B',
  accentInk: '#FFFFFF',
  highlight: '#FFE100',
  highlightInk: '#111111',
  bar: '#000000',
  barInk: '#FFE100',
  pattern: 'rgba(255,225,0,0.10)',
  link: '#5FB0FF',
  scrim: 'rgba(0,0,0,0.7)',
  statusBar: 'light',
};

/** The theme choice from Settings, and a way to change it. Provided by ThemeModeProvider. */
export const ThemeModeContext = createContext<{ mode: ThemeMode; setMode: (mode: ThemeMode) => void }>({
  mode: 'system',
  setMode: () => {},
});

export function useThemeMode() {
  return useContext(ThemeModeContext);
}

/** The colours to draw with: the choice from Settings, or the phone's light or dark setting. */
export function useTheme(): Theme {
  const phone = useColorScheme();
  const { mode } = useContext(ThemeModeContext);
  return resolveScheme(mode, phone) === 'dark' ? darkTheme : lightTheme;
}

/** Font family names, as registered in app/_layout.tsx. */
export const fonts = {
  /** Titles, badges, buttons and tabs. English letters only. */
  display: 'DelaGothicOne',
  body: 'Barlow_400Regular',
  bodyMedium: 'Barlow_500Medium',
  bodySemiBold: 'Barlow_600SemiBold',
  numMedium: 'BarlowCondensed_500Medium',
  numSemiBold: 'BarlowCondensed_600SemiBold',
  numBold: 'BarlowCondensed_700Bold',
} as const;

/** Smallest side of anything the user taps. */
export const minTouch = 48;

/** Width of the thick flyer border on boxes and buttons. */
export const borderWidth = 3;

/** How far the hard shadow sits below and to the right of a box. */
export const shadowOffset = 5;
