import type { QueryKey } from '@tanstack/react-query';

import { ACCOUNT_READ_QUERY_KEYS } from 'modules/query';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';

export const COLLECTOR_CONFIG = {
  baseAssetFallback: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  oracleUpdateInterval: 86400n,
  redeemHandlingInterval: 3600n,
} as const;

// What a vault deposit or withdrawal whose outcome could not be read leaves
// stale: the vault's own queries (`vaultScope`, a key prefix), the shared
// queue, request and TVL reads of this module, and the account's wagmi reads
export const getVaultRefetchScope = (
  vaultScope: QueryKey,
): readonly QueryKey[] => [
  vaultScope,
  mellowMetaVaultsKeys.all,
  ...ACCOUNT_READ_QUERY_KEYS,
];

export const WITHDRAWAL_WAITING_TIME_TOOLTIP =
  'Withdrawals are instant when the buffer has enough liquidity to cover your request. Larger requests go to the withdrawal queue, usually settled within 72 hours but occasionally longer depending on size.';

export const ACTIVE_FEES_TOOLTIP =
  "Displays the vault's current fees. Fees are flexible and may change to reflect market conditions. The AUM fee (a percentage of total holdings) cannot exceed 0.5%, and the performance fee (a percentage of yield earned) cannot exceed 20%.";
