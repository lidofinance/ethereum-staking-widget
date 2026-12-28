import { mainnet } from 'viem/chains';

import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import { COWSWAP_NETWORKS, createCowswapProfile } from 'modules/dexes/cowswap';

// TODO: GITHUB_RAW_MAIN_PATH once the lists with the L2 entries are on main
const TOKEN_LISTS_URL =
  'https://raw.githubusercontent.com/lidofinance/ethereum-staking-widget/feature/simple/public/token-lists';

export const WITHDRAWALS_COWSWAP_PROFILE = createCowswapProfile({
  appCode: 'Lido dApp Staking',
  sellTokens: [
    { key: 'lido', decimals: 18, oracleFeed: 'STETH_USD' },
    // wstETH is priced as stETH × stEthPerToken
    { key: 'wsteth', decimals: 18, oracleFeed: 'WSTETH_USD' },
  ],
  // the swap tab tokens except stETH/wstETH
  buyTokens: [
    { key: 'eth', decimals: 18, oracleFeed: 'ETH_USD' },
    { key: 'ldo', decimals: 18, oracleFeed: 'LDO_USD' },
    { key: 'weth', decimals: 18, oracleFeed: 'ETH_USD' },
    { key: 'usdc', decimals: 6, oracleFeed: 'USDC_USD' },
    { key: 'usdt', decimals: 6, oracleFeed: 'USDT_USD' },
    { key: 'usde', decimals: 18, oracleFeed: 'USDE_USD' },
    { key: 'dai', decimals: 18, oracleFeed: 'DAI_USD' },
    // USDS priced via DAI/USD
    { key: 'usds', decimals: 18, oracleFeed: 'DAI_USD' },
    { key: 'pyusd', decimals: 6, oracleFeed: 'PYUSD_USD' },
    { key: 'wbtc', decimals: 8, oracleFeed: 'BTC_USD' },
    { key: 'cbbtc', decimals: 8, oracleFeed: 'CBBTC_USD' },
    { key: 'rlusd', decimals: 18, oracleFeed: 'RLUSD_USD' },
    { key: 'usdg', decimals: 6, oracleFeed: 'USDG_USD' },
    { key: 'link', decimals: 18, oracleFeed: 'LINK_USD' },
    { key: 'uni', decimals: 18, oracleFeed: 'UNI_USD' },
    { key: 'aave', decimals: 18, oracleFeed: 'AAVE_USD' },
    { key: 'eurc', decimals: 6, oracleFeed: 'EURC_USD' },
    { key: 'gho', decimals: 18, oracleFeed: 'GHO_USD' },
    { key: 'paxg', decimals: 18, oracleFeed: 'PAXG_USD' },
    { key: 'tbtc', decimals: 18, oracleFeed: 'TBTC_USD' },
    { key: 'lbtc', decimals: 8, oracleFeed: 'LBTC_USD' },
    { key: 'cbeth', decimals: 18, oracleFeed: 'CBETH_USD' },
    { key: 'susde', decimals: 18, oracleFeed: 'SUSDE_USD' },
    { key: 'reth', decimals: 18, oracleFeed: 'RETH_USD' },
    { key: 'weeth', decimals: 18, oracleFeed: 'WEETH_USD' },
    { key: 'meth', decimals: 18, oracleFeed: 'METH_USD' },
  ],
  // stETH is mainnet-only, L2s sell wstETH
  defaultPair: { sell: ['lido', 'wsteth'], buy: ['eth'] },
  prioritizedTokens: [
    { key: 'weth' },
    { key: 'usdc' },
    { key: 'usds' },
    { key: 'usdt' },
    { key: 'wbtc' },
    { key: 'ldo', chainIds: [mainnet.id] },
  ],
  tokenLists: {
    sell: {
      url: `${TOKEN_LISTS_URL}/withdrawals-dex-sell-tokenlist.json`,
      fallback: 'token-lists/withdrawals-dex-sell-tokenlist.json',
    },
    buy: {
      url: `${TOKEN_LISTS_URL}/withdrawals-dex-buy-tokenlist-v2.json`,
      fallback: 'token-lists/withdrawals-dex-buy-tokenlist-v2.json',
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
    signedOrderMismatch:
      MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderMismatch,
    signedOrderMismatchProceed:
      MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderMismatchProceed,
    signedOrderUnverified:
      MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderUnverified,
    signedOrderUnverifiedRetry:
      MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderUnverifiedRetry,
  },
});
