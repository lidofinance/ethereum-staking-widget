import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import { COWSWAP_NETWORKS, createCowswapProfile } from 'modules/dexes/cowswap';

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
  // TODO: back to the GitHub lists once the L2 entries are on main; the
  // self-hosted ones until then
  tokenLists: {
    sell: { fallback: 'token-lists/withdrawals-dex-sell-tokenlist.json' },
    buy: { fallback: 'token-lists/withdrawals-dex-buy-tokenlist.json' },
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
