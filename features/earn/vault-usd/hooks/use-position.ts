import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import {
  publicQueryOptions,
  useDappStatus,
  useMainnetOnlyWagmi,
} from 'modules/web3';
import { useUsdcToUsd } from 'shared/hooks/use-usdc-to-usd';

import { USD_VAULT_QUERY_SCOPE } from '../consts';
import { getShareManagerEARNUSD } from '../contracts';
import { getUsdWithdrawalParams } from '../withdraw/utils';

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
    ...publicQueryOptions({
      queryKey: [
        USD_VAULT_QUERY_SCOPE,
        'shares-to-usdc',
        { shares: String(earnusdShares) },
      ],
      queryFn: async () => {
        const { assets } = await getUsdWithdrawalParams({
          shares: earnusdShares,
          publicClient: publicClientMainnet,
        });
        return assets;
      },
    }),
    enabled: isEnabled && !!earnusdBalanceQuery.data?.earnusdSharesBalance,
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
