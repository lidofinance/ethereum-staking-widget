import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { getContractAddress } from 'config/networks/contract-address';
import { CHAINS } from 'consts/chains';
import { getMellowUserPointsWei } from 'features/earn/shared/api/mellow-points';
import { earnKeys } from 'features/earn/query-keys';
import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { standardFetcher } from 'utils/standardFetcher';

import { STG_STATS_ORIGIN } from '../consts';
import { getSTGShareManagerSTRETH } from '../contracts';
import { getWithdrawalParams } from '../withdraw/utils';

import type { Address, PublicClient } from 'viem';

/** the account's strETH shares; the withdraw form validates against the same cache */
export const stgPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.stg.position({ account: address })
      : earnKeys.stg.position.all,
    queryFn: address
      ? async () => {
          const shareManager = getSTGShareManagerSTRETH(publicClient);

          const strethSharesBalance = await shareManager.read.balanceOf([
            address,
          ]);

          return {
            strethSharesBalance,
            strethTokenAddress: shareManager.address,
          };
        }
      : skipToken,
  });

/** the account's Mellow points for the STG vault, in wei */
const stgMellowPointsQueryOptions = (address: Address | undefined) =>
  queryOptions({
    queryKey: address
      ? earnKeys.stg.mellowPoints({ account: address })
      : earnKeys.stg.mellowPoints.all,
    queryFn: address
      ? async () => {
          const stgVaultAddress = getContractAddress(
            CHAINS.Mainnet,
            'stgVault',
          );
          invariant(stgVaultAddress, 'No STG vault address found');

          const userPointsUrl = `${STG_STATS_ORIGIN}/v1/chain/1/users/${address}`;
          // validated and converted to wei here, so components never parse it
          return getMellowUserPointsWei(
            await standardFetcher<unknown>(userPointsUrl),
            stgVaultAddress,
          );
        }
      : skipToken,
  });

export const useSTGPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const strethBalanceQuery = useQuery({
    ...stgPositionQueryOptions(publicClientMainnet, address),
    enabled: isDappActive,
  });

  const strethShares = strethBalanceQuery.data?.strethSharesBalance ?? 0n;

  const mellowPointsBalanceQuery = useQuery({
    ...stgMellowPointsQueryOptions(address),
    enabled: isDappActive,
  });

  const strethToWstethQuery = useQuery({
    ...publicQueryOptions({
      queryKey: earnKeys.stg.sharesToWsteth({ shares: String(strethShares) }),
      queryFn: async () => {
        const { assets } = await getWithdrawalParams({
          shares: strethShares,
          publicClient: publicClientMainnet,
        });
        return assets;
      },
    }),
    enabled: isEnabled && !!strethBalanceQuery.data?.strethSharesBalance,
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
