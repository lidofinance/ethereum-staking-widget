import invariant from 'tiny-invariant';
import { WalletClient } from 'viem';
import { useMemo } from 'react';
import {
  getVaultRefetchScope,
  useDepositClaim,
} from 'modules/mellow-meta-vaults';
import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3/web3-provider';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

import { getVaultWritableContract } from '../../contracts';
import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';

export const useEthVaultDepositClaim = (onRetry?: () => void) => {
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
    willReceiveToken: ETH_VAULT_TOKEN_SYMBOL,
    onRetry,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnEthDepositClaim,
    refetchScope: getVaultRefetchScope(ETH_VAULT_QUERY_SCOPE),
  });
};
