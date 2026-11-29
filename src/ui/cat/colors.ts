import { darkTheme, useTheme, type Theme } from '@/ui/theme';

/** The cat's paint box. The cat is drawn like a sticker, so its own ink stays black in both modes. */
export type CatColors = {
  ink: string;
  fur: string;
  /** The far arm and leg, under a screentone of ink dots. */
  furFar: string;
  /** A thick edge around the whole cat, so it stands out in dark mode. null in light mode. */
  sticker: string | null;
  main: string;
  mainDot: string;
  helper: string;
  burst: string;
  /** Floor line and shadow: the page ink, so they follow the theme. */
  stageInk: string;
  yellow: string;
  red: string;
  steel: string;
  plate: string;
  pink: string;
  /** Benches, pads and machine frames. */
  pad: string;
  frame: string;
};

export function catColors(theme: Theme): CatColors {
  const dark = theme === darkTheme;
  return {
    ink: '#111111',
    fur: '#FFFFFF',
    furFar: '#D6CDB6',
    sticker: dark ? theme.border : null,
    main: theme.accent,
    mainDot: dark ? '#B3000D' : '#9E000C',
    helper: dark ? '#FF9AA2' : '#FFA3AA',
    burst: dark ? '#3A3500' : theme.highlight,
    stageInk: theme.ink,
    yellow: theme.highlight,
    red: theme.accent,
    steel: '#9A9A9A',
    plate: '#2B2B2B',
    pink: '#FFB3BE',
    pad: dark ? '#C4122A' : '#E60012',
    frame: dark ? '#6E6E6E' : '#3A3A3A',
  };
}

export function useCatColors(): CatColors {
  return catColors(useTheme());
}
