import {
  getVaultRefetchScope,
  useDepositCancel,
} from 'modules/mellow-meta-vaults';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { getAsyncDepositQueueWritableContract } from '../../contracts';
import type { UsdDepositToken } from '../../types';
import { USD_VAULT_QUERY_SCOPE } from '../../consts';

// For old users who deposited before the sync queue migration
export const useUsdVaultDepositCancel = (onRetry?: () => void) => {
  return useDepositCancel<UsdDepositToken>({
    depositQueueGetter: getAsyncDepositQueueWritableContract,
    onRetry,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnUsdDepositCancel,
    refetchScope: getVaultRefetchScope(USD_VAULT_QUERY_SCOPE),
  });
};
