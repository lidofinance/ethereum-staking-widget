import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { getShareManagerEARNUSD } from '../contracts';
import { getUsdWithdrawalParams } from '../withdraw/utils';
import { useUsdcToUsd } from 'shared/hooks/use-usdc-to-usd';
import { USD_VAULT_QUERY_SCOPE } from '../consts';

import type { Address, PublicClient } from 'viem';

/** the account's earnUSD shares; the withdraw form validates against the same cache */
export const usdVaultPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [USD_VAULT_QUERY_SCOPE, 'position', { address }] as const,
    queryFn: async () => {
      invariant(address, 'No address provided');
      const shareManager = getShareManagerEARNUSD(publicClient);

      const earnusdSharesBalance = await shareManager.read.balanceOf([address]);

      return {
        earnusdSharesBalance,
        earnusdTokenAddress: shareManager.address,
      };
    },
  });

export const useUsdVaultPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const earnusdBalanceQuery = useQuery({
    ...usdVaultPositionQueryOptions(publicClientMainnet, address),
    enabled: isEnabled,
  });

  const earnusdShares = earnusdBalanceQuery.data?.earnusdSharesBalance ?? 0n;

  const earnusdToUsdcQuery = useQuery({
    queryKey: [
      USD_VAULT_QUERY_SCOPE,
      'position',
      'usd',
      { shares: earnusdShares },
    ] as const,
    enabled: isEnabled && !!earnusdBalanceQuery.data?.earnusdSharesBalance,
    queryFn: async () => {
      invariant(publicClientMainnet, 'Public client is not available');

      const { assets: assetsUsdc } = await getUsdWithdrawalParams({
        shares: earnusdShares,
        publicClient: publicClientMainnet,
      });

      return assetsUsdc;
    },
  });

  const data = isEnabled ? earnusdBalanceQuery.data : undefined;
  const usdc = earnusdToUsdcQuery.data;

  const { usdAmount, ...usdQuery } = useUsdcToUsd(usdc);

  return {
    ...earnusdBalanceQuery,
    isLoading: earnusdBalanceQuery.isLoading || earnusdToUsdcQuery.isLoading,
    data,
    earnusdSharesBalance: data?.earnusdSharesBalance,
    usdQuery,
    usdBalance: usdAmount ?? 0,
    usdcAmount: usdc,
  };
};
