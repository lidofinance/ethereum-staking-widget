import invariant from 'tiny-invariant';
import { queryOptions, useQuery } from '@tanstack/react-query';

import { useEthUsd } from 'shared/hooks/use-eth-usd';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import {
  getGGVAccountantContract,
  getGGVLensContract,
  getGGVVaultContract,
} from '../contracts';
import { GGV_QUERY_SCOPE } from '../consts';

import type { Address, PublicClient } from 'viem';

/** the account's GG shares; the withdraw form validates against the same cache */
export const ggvPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [GGV_QUERY_SCOPE, 'position', { address }] as const,
    queryFn: async () => {
      invariant(address, 'needs an account');
      const vault = getGGVVaultContract(publicClient);
      const accountant = getGGVAccountantContract(publicClient);
      const lens = getGGVLensContract(publicClient);

      // lens helper contains shares and underlying token balance fetchers
      const [sharesBalance, wethBalance] = await Promise.all([
        // fetch vault position from lens helper
        lens.read.balanceOf([address, vault.address]),
        // fetch vault position in WETH from lens helper
        lens.read.balanceOfInAssets([
          address,
          vault.address,
          accountant.address,
        ]),
      ]);

      return {
        sharesBalance,
        wethBalance,
        ggvTokenAddress: vault.address,
      };
    },
  });

export const useGGVPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const query = useQuery({
    ...ggvPositionQueryOptions(publicClientMainnet, address),
    enabled: isEnabled,
  });

  const data = isEnabled ? query.data : undefined;

  const { usdAmount, ...usdQuery } = useEthUsd(data?.wethBalance);

  return {
    ...query,
    usdQuery,
    ggvTokenAddress: data?.ggvTokenAddress,
    sharesBalance: data?.sharesBalance,
    wethBalance: data?.wethBalance,
    usdBalance: usdAmount,
  };
};
