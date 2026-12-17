import { useMemo } from 'react';
import { WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3';
import {
  getVaultRefetchScope,
  useWithdraw,
  type VaultQuote,
} from 'modules/mellow-meta-vaults';
import { TOKENS } from 'consts/tokens';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { earnKeys } from 'features/earn/query-keys';

import {
  getCollectorContract,
  getOracleContract,
  getRedeemQueueWritableContract,
  getSyncRedeemQueueWritableContract,
} from '../../contracts';

import type { UsdWithdrawToken } from '../../types';

type UseUsdVaultWithdrawArgs = {
  onRetry: () => void;
  // the payout token, which decides the redeem queues
  token: UsdWithdrawToken;
  // the quote the form displays and its refetch: the withdrawal is held to it
  shownQuote: VaultQuote | undefined;
  refetchQuote: (() => unknown) | undefined;
};

export const useUsdVaultWithdraw = ({
  onRetry,
  token,
  shownQuote,
  refetchQuote,
}: UseUsdVaultWithdrawArgs) => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const collector = useMemo(
    () => getCollectorContract(publicClientMainnet),
    [publicClientMainnet],
  );

  const oracle = useMemo(
    () => getOracleContract(publicClientMainnet),
    [publicClientMainnet],
  );

  const asyncRedeemQueue = useMemo(() => {
    return getRedeemQueueWritableContract({
      publicClient: publicClientMainnet,
      walletClient: core.walletClient as WalletClient,
      token,
    });
  }, [publicClientMainnet, core.walletClient, token]);

  const syncRedeemQueue = useMemo(() => {
    return getSyncRedeemQueueWritableContract({
      publicClient: publicClientMainnet,
      walletClient: core.walletClient as WalletClient,
      token,
    });
  }, [publicClientMainnet, core.walletClient, token]);

  return useWithdraw({
    collector,
    asyncRedeemQueue,
    syncRedeemQueue,
    oracle,
    shownQuote,
    refetchQuote,
    token: TOKENS.earnusd,
    willReceiveToken: token,
    onRetry,
    matomoEventStart: MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalStart,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalFinish,
    refetchScope: getVaultRefetchScope(earnKeys.usdVault.all),
  });
};
