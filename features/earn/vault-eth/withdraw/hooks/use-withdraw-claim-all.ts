import { useMemo } from 'react';
import { WalletClient } from 'viem';
import invariant from 'tiny-invariant';
import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3';
import { getVaultRefetchScope } from 'modules/mellow-meta-vaults';
import { useWithdrawClaimAll } from 'modules/mellow-meta-vaults/hooks/use-withdraw-claim-all';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

import { getRedeemQueueWritableContractWSTETH } from '../../contracts';
import { useEthVaultWithdrawRequests } from './use-withdraw-requests';

export const useEthVaultWithdrawClaimAll = (onRetry?: () => void) => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const { data } = useEthVaultWithdrawRequests();

  const redeemQueue = useMemo(
    () =>
      getRedeemQueueWritableContractWSTETH(
        publicClientMainnet,
        core.walletClient as WalletClient,
      ),
    [publicClientMainnet, core.walletClient],
  );

  const claimableRequests = data?.claimableRequests ?? [];

  return useWithdrawClaimAll({
    redeemQueue,
    token: TOKEN_SYMBOLS.wsteth,
    claimableRequests,
    onRetry,
    refetchScope: getVaultRefetchScope(ETH_VAULT_QUERY_SCOPE),
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnEthWithdrawalClaimAll,
  });
};
