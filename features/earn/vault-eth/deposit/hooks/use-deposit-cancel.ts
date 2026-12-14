import {
  getVaultRefetchScope,
  useDepositCancel,
} from 'modules/mellow-meta-vaults';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

import { getLegacyAsyncDepositQueueWritableContract } from '../../contracts';
import { EthDepositTokenForm } from '../../types';

export const useEthVaultDepositCancel = (onRetry?: () => void) => {
  return useDepositCancel<EthDepositTokenForm>({
    depositQueueGetter: getLegacyAsyncDepositQueueWritableContract,
    onRetry,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnEthDepositCancel,
    refetchScope: getVaultRefetchScope(ETH_VAULT_QUERY_SCOPE),
  });
};
