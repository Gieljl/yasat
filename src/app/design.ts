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
  }
  interface ThemeOptions {
    design?: Design;
  }
}

const INK = '#16161a';
/** The red of hearts and diamonds. */
const CARD_RED = '#c4162a';
const SERIF = 'Besley, Georgia, "Times New Roman", serif';

/** The app around the cards is a card table: green cloth, cream buttons, red card backs. */
const GREEN = '#14532d';
const CREAM = '#f6e7b4';
/** The color of the classic design. Here only in the logo. */
const MINT = '#7df3e1';
const BAR = '#082313';
const CARD_BACK = '#8f1d2c';
/** Around a chosen card in dark mode. */
const GOLD = '#f2c14e';

export const useIsNewDesign = (): boolean => useTheme().design === 'new';

/** The bar at the bottom and above the pages: dark in both modes. */
export const barColor = (theme: Theme): string => (theme.design === 'new' ? BAR : '#424242');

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

export function newDesignTheme(mode: 'light' | 'dark', options: ThemeOptions = {}): Theme {
  const light = mode === 'light';
  return createTheme({
    design: 'new',
    palette: {
      mode,
      primary: { main: light ? GREEN : CREAM, light: CREAM, contrastText: light ? CREAM : INK },
      secondary: { main: light ? CARD_RED : '#dc3349', contrastText: '#fff' },
      background: light
        ? { default: '#e9f0e8', paper: '#fff' }
        : { default: GREEN, paper: '#0c371d' },
      text: light
        ? { primary: INK, secondary: '#48594b' }
        : { primary: '#f8f8fa', secondary: '#b9cfbd' },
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

export { CARD_BACK, CARD_RED, GOLD, INK, MINT, SERIF };
