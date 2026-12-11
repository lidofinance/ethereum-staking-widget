import { TOKEN_SYMBOLS } from 'consts/tokens';

// Pure (server-importable) values live in consts-data.ts; re-exported here
// so frontend import sites keep working unchanged.
export * from './consts-data';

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
