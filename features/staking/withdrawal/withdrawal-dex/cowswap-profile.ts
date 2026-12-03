import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import {
  COWSWAP_NETWORKS,
  cowSwapThemeDark,
  cowSwapThemeLight,
  createCowswapProfile,
  type CowswapWidgetStyle,
} from 'modules/dexes/cowswap';

// TODO: GITHUB_RAW_MAIN_PATH once the lists with the L2 entries are on main
const TOKEN_LISTS_URL =
  'https://raw.githubusercontent.com/lidofinance/ethereum-staking-widget/feature/superapp-stake/public/token-lists';

export const WITHDRAWALS_COWSWAP_PROFILE = createCowswapProfile({
  appCode: 'Lido dApp Staking',
  sellTokens: [
    { key: 'lido', decimals: 18, oracleFeed: 'STETH_USD' },
    // wstETH is priced as stETH × stEthPerToken
    { key: 'wsteth', decimals: 18, oracleFeed: 'WSTETH_USD' },
  ],
  buyTokens: [
    { key: 'eth', decimals: 18, oracleFeed: 'ETH_USD' },
    { key: 'weth', decimals: 18, oracleFeed: 'ETH_USD' },
    { key: 'usdc', decimals: 6, oracleFeed: 'USDC_USD' },
    { key: 'usdt', decimals: 6, oracleFeed: 'USDT_USD' },
    // USDS priced via DAI/USD
    { key: 'usds', decimals: 18, oracleFeed: 'DAI_USD' },
    { key: 'wbtc', decimals: 8, oracleFeed: 'BTC_USD' },
  ],
  // stETH is mainnet-only, L2s sell wstETH
  defaultPair: { sell: ['lido', 'wsteth'], buy: ['eth'] },
  tokenLists: {
    sell: {
      url: `${TOKEN_LISTS_URL}/withdrawals-dex-sell-tokenlist.json`,
      fallback: 'token-lists/withdrawals-dex-sell-tokenlist.json',
    },
    buy: {
      url: `${TOKEN_LISTS_URL}/withdrawals-dex-buy-tokenlist.json`,
      fallback: 'token-lists/withdrawals-dex-buy-tokenlist.json',
    },
  },
  // every network with CoW contracts and a partner fee recipient; L2s sell
  // their bridged wstETH
  networks: COWSWAP_NETWORKS,
  analytics: {
    quoteViewed: MATOMO_TX_EVENTS_TYPES.withdrawalDexQuoteViewed,
    quoteError: MATOMO_TX_EVENTS_TYPES.withdrawalDexQuoteError,
    swapStart: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapStart,
    swapPosted: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapPosted,
    swapFinish: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapFinish,
    swapCancel: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapCancel,
  },
});

// one look on every network, on the page card: its surface under the widget
export const WITHDRAWALS_WIDGET_STYLE: CowswapWidgetStyle = {
  light: {
    card: cowSwapThemeLight.paper,
    palette: { ...cowSwapThemeLight, text: '#00234E' },
  },
  // the widget darkens `paper` by 7% lightness for the inputs: #202031
  dark: {
    card: '#181825',
    palette: { ...cowSwapThemeDark, paper: '#2E2E47' },
  },
};
