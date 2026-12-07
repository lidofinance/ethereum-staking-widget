import { TOKEN_SYMBOLS } from 'consts/tokens';

export const STG_TOKEN_SYMBOL = TOKEN_SYMBOLS.streth;

// The first item of all STG query keys. Refetch uses it to update all of them.
export const STG_QUERY_SCOPE = 'stg';

export const STG_DEPOSIT_TOKENS = [
  TOKEN_SYMBOLS.eth,
  TOKEN_SYMBOLS.weth,
  TOKEN_SYMBOLS.wsteth,
] as const;

export type STGDepositTokens = (typeof STG_DEPOSIT_TOKENS)[number];

export const STG_VAULT_DESCRIPTION =
  'Lido stRATEGY gives users exposure to a range of leading DeFi protocols targeting increased rewards, plus additional Mellow points';

export const MELLOW_POINT_SYMBOL = 'Mellow';

export const STG_COLLECTOR_CONFIG = {
  baseAssetFallback: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  oracleUpdateInterval: 86400n,
  redeemHandlingInterval: 3600n,
} as const;

export const STG_STATS_ORIGIN = 'https://api.mellow.finance';
