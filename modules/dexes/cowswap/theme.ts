import { CowSwapWidgetPalette } from '@cowprotocol/widget-react';
import { arbitrum, base, linea, mainnet } from 'viem/chains';

// literal colors: the widget renders in an iframe, the app's CSS variables do not reach it
const PRIMARY = '#00a3ff';
const WARNING = '#EC8600';
const DANGER = '#e14d4d';
const SUCCESS = '#53BA95';

export const cowSwapThemeDark: CowSwapWidgetPalette = {
  baseTheme: 'dark',
  primary: PRIMARY,
  background: '#1c1c21',
  paper: '#2D2D35',
  text: '#fff',
  warning: WARNING,
  alert: '#FFFAE0',
  danger: DANGER,
  info: WARNING,
  success: SUCCESS,
};

export const cowSwapThemeLight: CowSwapWidgetPalette = {
  baseTheme: 'light',
  primary: PRIMARY,
  background: '#F2F2F2',
  paper: '#fff',
  text: '#273852',
  warning: WARNING,
  alert: WARNING,
  danger: DANGER,
  info: WARNING,
  success: SUCCESS,
};

export type ChainWidgetStyle = {
  // card background, set as an inline style: the palette `paper` is parsed as a color
  card: string;
  // popups, token buttons and modals take the palette `paper`; the widget darkens it by 7% lightness for the amount inputs
  palette: CowSwapWidgetPalette;
};

export type CowswapWidgetStyle = Record<'light' | 'dark', ChainWidgetStyle>;

type ChainPalettes = {
  light: { card: string };
  dark: { card: string; paper: string };
};

const chainStyle = ({ light, dark }: ChainPalettes): CowswapWidgetStyle => ({
  light: { card: light.card, palette: cowSwapThemeLight },
  dark: {
    card: dark.card,
    palette: { ...cowSwapThemeDark, paper: dark.paper },
  },
});

// widget colors per network from the design (Widget UI Guide, "Swap - Networks"); the dark `paper` is picked so the
// derived input color matches the design. Linea is sampled from a mockup, TODO: exact values
export const CHAIN_WIDGET_STYLE: Record<number, CowswapWidgetStyle> = {
  [mainnet.id]: chainStyle({
    light: { card: cowSwapThemeLight.paper },
    // inputs #17171B
    dark: { card: cowSwapThemeDark.paper, paper: '#27272F' },
  }),
  [base.id]: chainStyle({
    light: { card: 'linear-gradient(180deg, #A9C5FF 0%, #DCE8FF 100%)' },
    // inputs #172238
    dark: {
      card: 'linear-gradient(180deg, #294985 0%, #213474 100%)',
      paper: '#21314F',
    },
  }),
  [arbitrum.id]: chainStyle({
    light: { card: 'linear-gradient(180deg, #8DD6FA 0%, #D1EAF7 100%)' },
    // inputs #132536
    dark: {
      card: 'linear-gradient(180deg, #155B83 0%, #2B4A86 100%)',
      paper: '#1C3750',
    },
  }),
  [linea.id]: chainStyle({
    light: { card: 'linear-gradient(180deg, #B2DDF2 0%, #99DAF8 100%)' },
    dark: {
      card: 'linear-gradient(180deg, #436CB1 0%, #382482 100%)',
      paper: '#29254C',
    },
  }),
};
