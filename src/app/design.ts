/**
 * The two designs of the Yasat game: the classic one, and the new one in which
 * the app is made of playing cards. The theme carries the design, so a
 * component asks it with `useIsNewDesign`. Regicide and Flip 7 stay classic.
 */
import { createTheme, useTheme, type Theme, type ThemeOptions } from '@mui/material/styles';

export type Design = 'classic' | 'new';

declare module '@mui/material/styles' {
  interface Theme {
    design?: Design;
    scheme?: Scheme;
  }
  interface ThemeOptions {
    design?: Design;
    scheme?: Scheme;
  }
}

const INK = '#16161a';
/** The red of hearts and diamonds. */
const CARD_RED = '#c4162a';
const SERIF = 'Besley, Georgia, "Times New Roman", serif';

/** The colors around the cards in the new design. The players bring the rest. */
export interface Scheme {
  /** Buttons and what is active, on a dark background. */
  accent: string;
  /** The table, and what lies on it, in dark mode. */
  table: string;
  paper: string;
  /** The table in light mode. */
  lightTable: string;
  bar: string;
  /** The back of a playing card. */
  back: string;
  /** Around a chosen card in dark mode, where the accent is as white as the card. */
  ring?: string;
  /** The notches of a chip in the accent color. */
  notch: string;
  /** Text that matters less, in dark and light mode. */
  quiet: string;
  lightQuiet: string;
}

export const SCHEMES = {
  black: {
    accent: '#ffffff',
    table: '#2b2b30',
    paper: '#1b1b1f',
    lightTable: '#f1f1f3',
    bar: '#111113',
    back: '#2b2b30',
    ring: '#f2c14e',
    notch: '#c4162a',
    quiet: '#b9b9c2',
    lightQuiet: '#55555e',
  },
  gold: {
    accent: '#f2c14e',
    table: '#28231a',
    paper: '#19150f',
    lightTable: '#f6f3ea',
    bar: '#0f0d09',
    back: '#4a3710',
    notch: '#ffffff',
    quiet: '#cbc0a8',
    lightQuiet: '#5f5742',
  },
  // The cloth of a card table, with red backs.
  green: {
    accent: '#f6e7b4',
    table: '#14532d',
    paper: '#0c371d',
    lightTable: '#edf3ec',
    bar: '#082313',
    back: '#8f1d2c',
    notch: '#8f1d2c',
    quiet: '#b9cfbd',
    lightQuiet: '#48594b',
  },
  blue: {
    accent: '#a3c8ff',
    table: '#17264a',
    paper: '#0e1830',
    lightTable: '#eef2f9',
    bar: '#0a1122',
    back: '#1f418c',
    notch: '#ffffff',
    quiet: '#b0bdd6',
    lightQuiet: '#4b566b',
  },
  purple: {
    accent: '#dabdff',
    table: '#2f2048',
    paper: '#1d132e',
    lightTable: '#f4f0fa',
    bar: '#140d20',
    back: '#54338a',
    notch: '#ffffff',
    quiet: '#c5b8d8',
    lightQuiet: '#5a4f6b',
  },
} satisfies Record<string, Scheme>;
export type SchemeName = keyof typeof SCHEMES;

export const useIsNewDesign = (): boolean => useTheme().design === 'new';

/** The bar at the bottom and above the pages: dark in both modes. */
export const barColor = (theme: Theme): string => theme.scheme?.bar ?? '#424242';

/** The checked table under the cards. Nothing in the classic design. */
export const tableCloth = (theme: Theme) => {
  if (theme.design !== 'new') return {};
  const check = theme.palette.mode === 'light' ? 'rgba(0,0,0,.028)' : 'rgba(255,255,255,.035)';
  const squares = `linear-gradient(45deg, ${check} 25%, transparent 25% 75%, ${check} 75%)`;
  return {
    fontFamily: SERIF,
    backgroundColor: theme.palette.background.default,
    backgroundImage: `${squares}, ${squares}`,
    backgroundSize: '28px 28px',
    backgroundPosition: '0 0, 14px 14px',
  };
};

export function newDesignTheme(
  mode: 'light' | 'dark',
  options: ThemeOptions = {},
  scheme: Scheme = SCHEMES.black,
): Theme {
  const light = mode === 'light';
  const { accent } = scheme;
  return createTheme({
    design: 'new',
    scheme,
    palette: {
      mode,
      primary: { main: light ? INK : accent, light: accent, contrastText: light ? accent : INK },
      secondary: { main: light ? CARD_RED : '#dc3349', contrastText: '#fff' },
      background: light
        ? { default: scheme.lightTable, paper: '#fff' }
        : { default: scheme.table, paper: scheme.paper },
      text: light
        ? { primary: INK, secondary: scheme.lightQuiet }
        : { primary: '#f8f8fa', secondary: scheme.quiet },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: SERIF,
      button: { textTransform: 'none', fontWeight: 700, fontSize: 16 },
      h5: { fontWeight: 900 },
      h6: { fontWeight: 900 },
    },
    components: {
      // MUI lightens paper in dark mode by its elevation.
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiAvatar: { styleOverrides: { circular: { borderRadius: 8 } } },
      MuiChip: { styleOverrides: { root: { borderRadius: 8, fontWeight: 700 } } },
      MuiDrawer: { styleOverrides: { paperAnchorBottom: { borderRadius: '20px 20px 0 0' } } },
    },
    ...options,
  });
}

/** A playing card is white in both modes, so what is on it needs the light theme. */
export const onCardTheme = newDesignTheme('light');

export { CARD_RED, INK, SERIF };
