import { useCallback, useMemo } from 'react';
import { WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import { useLidoSDK, useMainnetOnlyWagmi } from 'modules/web3';
import { getVaultRefetchScope } from 'modules/mellow-meta-vaults';
import { useWithdrawClaim } from 'modules/mellow-meta-vaults/hooks/use-withdraw-claim';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';
import { earnKeys } from 'features/earn/query-keys';

import { getRedeemQueueWritableContract } from '../../contracts';

import type { UsdWithdrawToken } from '../../types';

const useUsdVaultWithdrawClaimForToken = (
  token: UsdWithdrawToken,
  onRetry?: () => void,
) => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const tokenSymbol = TOKEN_SYMBOLS[token];

  const redeemQueue = useMemo(
    () =>
      getRedeemQueueWritableContract({
        publicClient: publicClientMainnet,
        walletClient: core.walletClient as WalletClient,
        token,
      }),
    [publicClientMainnet, core.walletClient, token],
  );

  return useWithdrawClaim({
    redeemQueue,
    token: tokenSymbol,
    onRetry,
    refetchScope: getVaultRefetchScope(earnKeys.usdVault.all),
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalClaim,
  });
};

export const useUsdVaultWithdrawClaim = (onRetry?: () => void) => {
  const usdc = useUsdVaultWithdrawClaimForToken(TOKENS.usdc, onRetry);
  const usdt = useUsdVaultWithdrawClaimForToken(TOKENS.usdt, onRetry);

  const withdrawClaim = useCallback(
    ({
      amount,
      timestamp,
      token,
    }: {
      amount: bigint;
      timestamp: number;
      token: UsdWithdrawToken;
    }) =>
      (token === TOKENS.usdt ? usdt : usdc).withdrawClaim({
        amount,
        timestamp,
      }),
    [usdc, usdt],
  );

  return {
    withdrawClaim,
    isClaiming: usdc.isClaiming || usdt.isClaiming,
  };
};
