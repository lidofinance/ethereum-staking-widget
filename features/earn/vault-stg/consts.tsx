import type { QueryKey } from '@tanstack/react-query';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ACCOUNT_READ_QUERY_KEYS, publicQueryKey } from 'modules/web3';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

// Pure (server-importable) values live in consts-data.ts; re-exported here
// so frontend import sites keep working unchanged.
export * from './consts-data';

export const STG_TOKEN_SYMBOL = TOKEN_SYMBOLS.streth;

// The scope of all STG query keys, after `public` for public reads.
// Refetch uses it to update all of them.
export const STG_QUERY_SCOPE = 'stg';

// Reads an STG tx changes. strETH is an EarnETH upgrade asset, so the EarnETH
// reads change too. The account reads cover the ERC-20 balances
export const STG_REFETCH_SCOPE: readonly QueryKey[] = [
  [STG_QUERY_SCOPE],
  publicQueryKey([STG_QUERY_SCOPE]),
  [ETH_VAULT_QUERY_SCOPE],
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
