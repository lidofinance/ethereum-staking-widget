import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { useUsdcToUsd } from 'shared/hooks/use-usdc-to-usd';
import { earnKeys } from 'features/earn/query-keys';

import { getShareManagerEARNUSD } from '../contracts';
import { getUsdWithdrawalParams } from '../withdraw/utils';

import type { Address, PublicClient } from 'viem';

/** the account's earnUSD shares; the withdraw form validates against the same cache */
export const usdVaultPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.usdVault.position({ account: address })
      : earnKeys.usdVault.position.all,
    queryFn: address
      ? async () => {
          const shareManager = getShareManagerEARNUSD(publicClient);

          const earnusdSharesBalance = await shareManager.read.balanceOf([
            address,
          ]);

          return {
            earnusdSharesBalance,
            earnusdTokenAddress: shareManager.address,
          };
        }
      : skipToken,
  });

export const useUsdVaultPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const earnusdBalanceQuery = useQuery({
    ...usdVaultPositionQueryOptions(publicClientMainnet, address),
    enabled: isDappActive,
  });

  const earnusdShares = earnusdBalanceQuery.data?.earnusdSharesBalance ?? 0n;

  const earnusdToUsdcQuery = useQuery({
    ...publicQueryOptions({
      queryKey: earnKeys.usdVault.sharesToUsdc({
        shares: String(earnusdShares),
      }),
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
