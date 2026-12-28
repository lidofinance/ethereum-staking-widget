import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { earnKeys } from 'features/earn/query-keys';

import { getDVVVaultContract } from '../contracts';

import type { Address, PublicClient } from 'viem';

/** the account's DVV shares; the withdraw form validates against the same cache */
export const dvvPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.dvv.position({ account: address })
      : earnKeys.dvv.position.all,
    queryFn: address
      ? async () => {
          const vault = getDVVVaultContract(publicClient);

          const sharesBalance = await vault.read.balanceOf([address]);
          const wstethBalance = await vault.read.convertToAssets([
            sharesBalance,
          ]);

          return {
            sharesBalance,
            wstethBalance,
            dvvTokenAddress: vault.address,
          };
        }
      : skipToken,
  });

export const useDVVPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const query = useQuery({
    ...dvvPositionQueryOptions(publicClientMainnet, address),
    enabled: isDappActive,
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
