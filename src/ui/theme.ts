import { useColorScheme } from 'react-native';

/** Colour tokens, taken from the CSS variables of docs/prototype-today.html. */
export type Theme = {
  ground: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  scrim: string;
};

export const lightTheme: Theme = {
  ground: '#EDEFF2',
  surface: '#FFFFFF',
  ink: '#17191C',
  muted: '#59616A',
  line: '#DCE0E5',
  accent: '#2B55E6',
  accentInk: '#FFFFFF',
  accentSoft: '#E3E9FD',
  scrim: 'rgba(20,22,26,0.45)',
};

export const darkTheme: Theme = {
  ground: '#121417',
  surface: '#1B1E22',
  ink: '#E9EBEE',
  muted: '#9AA2AB',
  line: '#2C3137',
  accent: '#7090FF',
  accentInk: '#0E1220',
  accentSoft: '#1F2742',
  scrim: 'rgba(0,0,0,0.6)',
};

/** Follows the system light or dark setting. */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}

/** Font family names, as registered in app/_layout.tsx. */
export const fonts = {
  body: 'Barlow_400Regular',
  bodyMedium: 'Barlow_500Medium',
  bodySemiBold: 'Barlow_600SemiBold',
  numMedium: 'BarlowCondensed_500Medium',
  numSemiBold: 'BarlowCondensed_600SemiBold',
  numBold: 'BarlowCondensed_700Bold',
} as const;

/** Smallest side of anything the user taps. */
export const minTouch = 48;
