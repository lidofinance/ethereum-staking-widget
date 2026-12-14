import { maxUint24, parseEther } from 'viem';
import type { QueryKey } from '@tanstack/react-query';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ACCOUNT_READ_QUERY_KEYS, publicQueryKey } from 'modules/web3';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

// Pure (server-importable) values live in consts-data.ts; re-exported here
// so frontend import sites keep working unchanged.
export * from './consts-data';

export const GGV_TOKEN_SYMBOL = TOKEN_SYMBOLS.gg;

// The scope of all GGV query keys, after `public` for public reads.
// Refetch uses it to update all of them.
export const GGV_QUERY_SCOPE = 'ggv';

// Reads a GGV tx changes: its own and the EarnETH ones, where GG is an
// upgrade asset. The account reads cover the ERC-20 balances
export const GGV_REFETCH_SCOPE: readonly QueryKey[] = [
  [GGV_QUERY_SCOPE],
  publicQueryKey([GGV_QUERY_SCOPE]),
  [ETH_VAULT_QUERY_SCOPE],
  ...ACCOUNT_READ_QUERY_KEYS,
];

export const MAX_REQUEST_DEADLINE = Number(maxUint24);

export const GGV_VAULT_DESCRIPTION =
  'Lido GGV (Golden Goose Vault) utilizes tried and tested strategies with premier DeFi protocols for increased rewards on deposits of ETH or (w)stETH.';

export const GGV_START_DATE = new Date('2025-09-03');

export const GGV_INCENTIVES = [
  parseEther('57.5'),
  parseEther('32'),
  parseEther('38.5'),
];

export const GGV_STATS_ORIGIN = 'https://api.sevenseas.capital';
