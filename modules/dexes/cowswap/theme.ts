import { CowSwapWidgetPalette } from '@cowprotocol/widget-react';

// literal colors: the widget renders in an iframe, the app's CSS variables do not reach it
const PRIMARY = '#00a3ff';
const WARNING = '#EC8600';
const DANGER = '#e14d4d';
const SUCCESS = '#53BA95';

type CowswapWidgetStyle = {
  // card background, set as an inline style: the palette `paper` is parsed as a color
  card: string;
  // popups, token buttons and modals take the palette `paper`; the widget darkens it by 7% lightness for the amount inputs
  palette: CowSwapWidgetPalette;
};

// the app's card surfaces: white, and #181825 with #202031 inputs in dark
export const COWSWAP_WIDGET_STYLE: Record<
  'light' | 'dark',
  CowswapWidgetStyle
> = {
  light: {
    card: '#fff',
    palette: {
      baseTheme: 'light',
      primary: PRIMARY,
      background: '#F2F2F2',
      paper: '#fff',
      text: '#00234E',
      warning: WARNING,
      alert: WARNING,
      danger: DANGER,
      info: WARNING,
      success: SUCCESS,
    },
  },
  dark: {
    card: '#181825',
    palette: {
      baseTheme: 'dark',
      primary: PRIMARY,
      background: '#1c1c21',
      paper: '#2E2E47',
      text: '#fff',
      warning: WARNING,
      alert: '#FFFAE0',
      danger: DANGER,
      info: WARNING,
      success: SUCCESS,
    },
  },
};
