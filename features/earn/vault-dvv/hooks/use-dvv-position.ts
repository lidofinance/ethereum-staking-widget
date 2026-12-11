import invariant from 'tiny-invariant';
import { queryOptions, useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';

import { getDVVVaultContract } from '../contracts';
import { DVV_QUERY_SCOPE } from '../consts';

import type { Address, PublicClient } from 'viem';

/** the account's DVV shares; the withdraw form validates against the same cache */
export const dvvPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [DVV_QUERY_SCOPE, 'position', { address }] as const,
    queryFn: async () => {
      invariant(address, 'needs an account');
      const vault = getDVVVaultContract(publicClient);

      const sharesBalance = await vault.read.balanceOf([address]);
      const wstethBalance = await vault.read.convertToAssets([sharesBalance]);

      return {
        sharesBalance,
        wstethBalance,
        dvvTokenAddress: vault.address,
      };
    },
  });

export const useDVVPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const query = useQuery({
    ...dvvPositionQueryOptions(publicClientMainnet, address),
    enabled: isEnabled,
  });

  const data = isEnabled ? query.data : undefined;

  const { usdAmount, ...usdQuery } = useWstethUsd(
    data?.wstethBalance,
    publicClientMainnet.chain?.id,
  );

  return {
    ...query,
    usdQuery,
    dvvTokenAddress: data?.dvvTokenAddress,
    sharesBalance: data?.sharesBalance,
    wstethBalance: data?.wstethBalance,
    usdBalance: usdAmount,
  };
};
