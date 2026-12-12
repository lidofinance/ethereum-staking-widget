import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { getContractAddress } from 'config/networks/contract-address';
import { CHAINS } from 'consts/chains';
import { standardFetcher } from 'utils/standardFetcher';
import { getSTGShareManagerSTRETH } from '../contracts';
import { getWithdrawalParams } from '../withdraw/utils';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { getMellowUserPointsWei } from 'features/earn/shared/api/mellow-points';
import { STG_STATS_ORIGIN, STG_QUERY_SCOPE } from '../consts';

import type { Address, PublicClient } from 'viem';

/** the account's strETH shares; the withdraw form validates against the same cache */
export const stgPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [STG_QUERY_SCOPE, 'position', { address }] as const,
    queryFn: async () => {
      invariant(address, 'needs an account');
      const shareManager = getSTGShareManagerSTRETH(publicClient);

      const strethSharesBalance = await shareManager.read.balanceOf([address]);

      return {
        strethSharesBalance,
        strethTokenAddress: shareManager.address,
      };
    },
  });

export const useSTGPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const stgVaultAddress = getContractAddress(CHAINS.Mainnet, 'stgVault');
  invariant(stgVaultAddress, 'No STG vault address found');

  const isEnabled = isDappActive && !!address;

  const strethBalanceQuery = useQuery({
    ...stgPositionQueryOptions(publicClientMainnet, address),
    enabled: isEnabled,
  });

  const strethShares = strethBalanceQuery.data?.strethSharesBalance ?? 0n;

  const mellowPointsBalanceQuery = useQuery({
    queryKey: [STG_QUERY_SCOPE, 'mellow-points', { address }] as const,
    enabled: isEnabled,
    queryFn: async () => {
      const userPointsUrl = `${STG_STATS_ORIGIN}/v1/chain/1/users/${address}`;
      // validated and converted to wei here, so components never parse it
      return getMellowUserPointsWei(
        await standardFetcher<unknown>(userPointsUrl),
        stgVaultAddress,
      );
    },
  });

  const strethToWstethQuery = useQuery({
    queryKey: [
      STG_QUERY_SCOPE,
      'position',
      'usd',
      { shares: String(strethShares) },
    ] as const,
    enabled: isEnabled && !!strethBalanceQuery.data?.strethSharesBalance,
    queryFn: async () => {
      invariant(publicClientMainnet, 'Public client is not available');

      const { assets: assetsWsteth } = await getWithdrawalParams({
        shares: strethShares,
        publicClient: publicClientMainnet,
      });
      return assetsWsteth;
    },
  });

  const data = isEnabled ? strethBalanceQuery.data : undefined;
  const wsteth = strethToWstethQuery.data;
  const mellowPoints = mellowPointsBalanceQuery.data;

  const { usdAmount, ...usdQuery } = useWstethUsd(
    wsteth,
    publicClientMainnet.chain?.id,
  );

  return {
    ...strethBalanceQuery,
    isLoading:
      strethBalanceQuery.isLoading ||
      mellowPointsBalanceQuery.isLoading ||
      strethToWstethQuery.isLoading,
    data,
    mellowPoints,
    strethSharesBalance: data?.strethSharesBalance,
    usdQuery,
    usdBalance: usdAmount ?? 0,
  };
};
