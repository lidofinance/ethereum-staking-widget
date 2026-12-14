import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import {
  publicQueryOptions,
  useDappStatus,
  useMainnetOnlyWagmi,
} from 'modules/web3';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

import { getShareManagerContractEARNETH } from '../contracts';
import { getWithdrawalParams } from '../withdraw/utils';

import type { Address, PublicClient } from 'viem';

/** the account's earnETH shares; the withdraw form validates against the same cache */
export const ethVaultPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [ETH_VAULT_QUERY_SCOPE, 'position', { address }] as const,
    queryFn: async () => {
      invariant(address, 'No address provided');

      const shareManager = getShareManagerContractEARNETH(publicClient);

      const earnethSharesBalance = await shareManager.read.balanceOf([address]);

      return {
        earnethSharesBalance,
        earnethTokenAddress: shareManager.address,
      };
    },
  });

export const useEthVaultPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const earnethBalanceQuery = useQuery({
    ...ethVaultPositionQueryOptions(publicClientMainnet, address),
    enabled: isEnabled,
  });

  const earnethShares = earnethBalanceQuery.data?.earnethSharesBalance ?? 0n;

  const earnethToWstethQuery = useQuery({
    ...publicQueryOptions({
      queryKey: [
        ETH_VAULT_QUERY_SCOPE,
        'shares-to-wsteth',
        { shares: String(earnethShares) },
      ],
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
