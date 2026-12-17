import {
  getVaultRefetchScope,
  useDepositCancel,
} from 'modules/mellow-meta-vaults';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { earnKeys } from 'features/earn/query-keys';

import { getAsyncDepositQueueWritableContract } from '../../contracts';

import type { UsdDepositToken } from '../../types';

// For old users who deposited before the sync queue migration
export const useUsdVaultDepositCancel = (onRetry?: () => void) => {
  return useDepositCancel<UsdDepositToken>({
    depositQueueGetter: getAsyncDepositQueueWritableContract,
    onRetry,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnUsdDepositCancel,
    refetchScope: getVaultRefetchScope(earnKeys.usdVault.all),
  });
};
