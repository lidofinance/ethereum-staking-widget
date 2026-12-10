import { useMemo } from 'react';
import { WalletClient } from 'viem';
import invariant from 'tiny-invariant';
import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3';
import { useWithdrawClaim } from 'modules/mellow-meta-vaults/hooks/use-withdraw-claim';
import { useTxModalStagesWithdrawClaim } from 'modules/mellow-meta-vaults/hooks/use-withdraw-claim-tx-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { getRedeemQueueWritableContractWSTETH } from '../../contracts';
import { useEthVaultWithdrawFormData } from './use-withdraw-form-data';
import type { TxRetryHandler } from 'shared/transaction-stage-modal';

export const useEthVaultWithdrawClaim = (onRetry?: TxRetryHandler) => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const { refetchData } = useEthVaultWithdrawFormData();

  const { txModalStages } = useTxModalStagesWithdrawClaim({
    willReceiveToken: TOKEN_SYMBOLS.wsteth,
    token: TOKEN_SYMBOLS.wsteth,
    operationText: 'Claiming',
  });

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
    txModalStages,
    onRetry,
    refetchTokenBalance: refetchData,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnEthWithdrawalClaim,
  });
};
