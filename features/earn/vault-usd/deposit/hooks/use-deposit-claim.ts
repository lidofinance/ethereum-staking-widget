import invariant from 'tiny-invariant';
import { WalletClient } from 'viem';
import { useMemo } from 'react';
import {
  getVaultRefetchScope,
  useDepositClaim,
} from 'modules/mellow-meta-vaults';
import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { earnKeys } from 'features/earn/query-keys';

import { getVaultWritableContract } from '../../contracts';
import { USD_VAULT_TOKEN_SYMBOL } from '../../consts';

export const useUsdVaultDepositClaim = (onRetry?: () => void) => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');
  const vault = useMemo(
    () =>
      getVaultWritableContract(
        publicClientMainnet,
        core.walletClient as WalletClient,
      ),
    [publicClientMainnet, core.walletClient],
  );

  return useDepositClaim({
    vault,
    willReceiveToken: USD_VAULT_TOKEN_SYMBOL,
    onRetry,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnUsdDepositClaim,
    refetchScope: getVaultRefetchScope(earnKeys.usdVault.all),
  });
};
