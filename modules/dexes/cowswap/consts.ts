import { config } from 'config';
import { arbitrum, base, linea, mainnet, sepolia } from 'viem/chains';
import { resolveCowswapBaseUrl } from 'scripts/csp/content-security-policy.mjs';

export const COWSWAP_WIDGET_ALLOWED_RPC_METHODS = new Set([
  // read-only
  'eth_accounts',
  'eth_requestAccounts',
  'eth_chainId',
  'eth_call',
  'eth_estimateGas',
  'eth_getBalance',
  'eth_getTransactionReceipt',
  'eth_getTransactionCount',
  'eth_feeHistory',
  // EIP-2255 (only-read)
  'wallet_getPermissions',
  // EOA
  'eth_signTypedData_v4',
  'eth_sendTransaction',
  // AA(EIP-5792)
  'wallet_getCapabilities',
  'wallet_sendCalls',
  'wallet_showCallsStatus',
  'wallet_getCallsStatus',
]);

export const SLIPPAGE_TOTAL_BPS = 10_000; // 100% (bps)
export const MAX_SLIPPAGE = 300; // 3% (bps)
export const PARTNER_FEE_BPS = 30; // 0.3% — Lido DAO treasury
export const PARTNER_FEE_PCT = PARTNER_FEE_BPS / 100;
export const MAX_PRICE_IMPACT_PERCENT = 3; // 3%
// just above the widget-lib 30s load timeout: a backup when its error callback is lost
export const COWSWAP_WIDGET_LOADING_TIMEOUT_MS = 1_000 * 35; // 35 seconds
// the widget's height until it measures its own content
export const COWSWAP_WIDGET_DEFAULT_HEIGHT_PX = 432;
// the widget card's corners; the iframe is clipped to them, so its token and network lists match the card
export const COWSWAP_CARD_RADIUS_PX = 24;
// the widget applies its palette and card style shortly after READY
export const COWSWAP_WIDGET_STYLES_DELAY_MS = 300;
export const MAX_ORDER_AGE_SECONDS = 60 * 30; // 30 minutes
export const MAX_ORDER_AGE_MINUTES = Math.floor(MAX_ORDER_AGE_SECONDS / 60);
export const TRADE_REPORT_EVENT_DEBOUNCE_MS = 3_000; // 3 seconds

// CoW API network names; signing on other chains is blocked
export const COWSWAP_API_NETWORKS: Record<number, string> = {
  [mainnet.id]: 'mainnet',
  [sepolia.id]: 'sepolia',
  [arbitrum.id]: 'arbitrum_one',
  [base.id]: 'base',
  [linea.id]: 'linea',
};

// the same form the CSP frame-src source uses (server header and IPFS meta tag)
export const COWSWAP_BASE_URL = resolveCowswapBaseUrl(
  config.cowswapWidgetBaseUrl,
);

// there is barn.api.cow.fi staging for API, but UI(even staging) uses prod API
const COWSWAP_API_BASE_URL = 'https://api.cow.fi';

export const COWSWAP_APPDATA_API = (appDataHex: string, environment: string) =>
  `${COWSWAP_API_BASE_URL}/${environment}/api/v1/app_data/${appDataHex}`;
export const COWSWAP_ORDER_API = (orderUID: string, environment: string) =>
  `${COWSWAP_API_BASE_URL}/${environment}/api/v1/orders/${orderUID}`;
export const COWSWAP_QUOTE_API = (environment: string) =>
  `${COWSWAP_API_BASE_URL}/${environment}/api/v1/quote`;

export const COWSWAP_API_TIMEOUT_MS = 30_000; // 30 seconds
