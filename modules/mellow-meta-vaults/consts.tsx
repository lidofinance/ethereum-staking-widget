import type { QueryKey } from '@tanstack/react-query';

import { ACCOUNT_READ_QUERY_KEYS, publicQueryKey } from 'modules/web3';

export const COLLECTOR_CONFIG = {
  baseAssetFallback: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  oracleUpdateInterval: 86400n,
  redeemHandlingInterval: 3600n,
} as const;

export const MELLOW_VAULTS_QUERY_SCOPE = 'mellow-meta-vault';

// What a vault deposit or withdrawal whose outcome could not be read leaves
// stale: the vault's own queries, the shared queue, request and TVL reads
// under this scope (public and wallet ones), and the account's wagmi reads
export const getVaultRefetchScope = (
  vaultQueryScope: string,
): readonly QueryKey[] => [
  [vaultQueryScope],
  publicQueryKey([vaultQueryScope]),
  [MELLOW_VAULTS_QUERY_SCOPE],
  publicQueryKey([MELLOW_VAULTS_QUERY_SCOPE]),
  ...ACCOUNT_READ_QUERY_KEYS,
];

export const WITHDRAWAL_WAITING_TIME_TOOLTIP =
  'Withdrawals are instant when the buffer has enough liquidity to cover your request. Larger requests go to the withdrawal queue, usually settled within 72 hours but occasionally longer depending on size.';

export const ACTIVE_FEES_TOOLTIP =
  "Displays the vault's current fees. Fees are flexible and may change to reflect market conditions. The AUM fee (a percentage of total holdings) cannot exceed 0.5%, and the performance fee (a percentage of yield earned) cannot exceed 20%.";
