import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { earnKeys } from 'features/earn/query-keys';

import { getShareManagerContractEARNETH } from '../contracts';
import { getWithdrawalParams } from '../withdraw/utils';

import type { Address, PublicClient } from 'viem';

/** the account's earnETH shares; the withdraw form validates against the same cache */
export const ethVaultPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.ethVault.position({ account: address })
      : earnKeys.ethVault.position.all,
    queryFn: address
      ? async () => {
          const shareManager = getShareManagerContractEARNETH(publicClient);

          const earnethSharesBalance = await shareManager.read.balanceOf([
            address,
          ]);

          return {
            earnethSharesBalance,
            earnethTokenAddress: shareManager.address,
          };
        }
      : skipToken,
  });

export const useEthVaultPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const earnethBalanceQuery = useQuery({
    ...ethVaultPositionQueryOptions(publicClientMainnet, address),
    enabled: isDappActive,
  });

  const earnethShares = earnethBalanceQuery.data?.earnethSharesBalance ?? 0n;

  const earnethToWstethQuery = useQuery({
    ...publicQueryOptions({
      queryKey: earnKeys.ethVault.sharesToWsteth({
        shares: String(earnethShares),
      }),
      queryFn: async () => {
        const { assets } = await getWithdrawalParams({
          shares: earnethShares,
          publicClient: publicClientMainnet,
        });
        return assets;
      },
    }),
    enabled: isEnabled && !!earnethBalanceQuery.data?.earnethSharesBalance,
  });

  const data = isEnabled ? earnethBalanceQuery.data : undefined;
  const wsteth = earnethToWstethQuery.data;

  const { usdAmount, ethAmount, ...usdQuery } = useWstethUsd(
    wsteth,
    publicClientMainnet.chain?.id,
  );

  return {
    ...earnethBalanceQuery,
    isLoading:
      earnethBalanceQuery.isLoading ||
      earnethToWstethQuery.isLoading ||
      usdQuery.isLoading,
    data,
    earnethSharesBalance: data?.earnethSharesBalance,
    usdQuery,
    usdBalance: usdAmount ?? 0,
    ethAmount,
  };
};
