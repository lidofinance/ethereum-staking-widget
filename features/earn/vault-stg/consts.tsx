import type { QueryKey } from '@tanstack/react-query';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ACCOUNT_READ_QUERY_KEYS } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

// Pure (server-importable) values live in consts-data.ts; re-exported here
// so frontend import sites keep working unchanged.
export * from './consts-data';

export const STG_TOKEN_SYMBOL = TOKEN_SYMBOLS.streth;

// Reads an STG tx changes. strETH is an EarnETH upgrade asset, so the EarnETH
// reads change too. The account reads cover the ERC-20 balances
export const STG_REFETCH_SCOPE: readonly QueryKey[] = [
  earnKeys.stg.all,
  earnKeys.ethVault.all,
  ...ACCOUNT_READ_QUERY_KEYS,
];

export const STG_DEPOSIT_TOKENS = [
  TOKEN_SYMBOLS.eth,
  TOKEN_SYMBOLS.weth,
  TOKEN_SYMBOLS.wsteth,
] as const;

export type STGDepositTokens = (typeof STG_DEPOSIT_TOKENS)[number];

export const STG_VAULT_DESCRIPTION =
  'Lido stRATEGY gives users exposure to a range of leading DeFi protocols targeting increased rewards, plus additional Mellow points';

export const MELLOW_POINT_SYMBOL = 'Mellow';
