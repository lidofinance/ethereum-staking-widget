import { useMemo } from 'react';
import { WalletClient } from 'viem';
import invariant from 'tiny-invariant';
import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3';
import { getVaultRefetchScope } from 'modules/mellow-meta-vaults';
import { useWithdrawClaim } from 'modules/mellow-meta-vaults/hooks/use-withdraw-claim';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

import { getRedeemQueueWritableContractWSTETH } from '../../contracts';

export const useEthVaultWithdrawClaim = (onRetry?: () => void) => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const redeemQueue = useMemo(
    () =>
      getRedeemQueueWritableContractWSTETH(
        publicClientMainnet,
        core.walletClient as WalletClient,
      ),
    [publicClientMainnet, core.walletClient],
  );

  return useWithdrawClaim({
    redeemQueue,
    token: TOKEN_SYMBOLS.wsteth,
    onRetry,
    refetchScope: getVaultRefetchScope(ETH_VAULT_QUERY_SCOPE),
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnEthWithdrawalClaim,
  });
};
