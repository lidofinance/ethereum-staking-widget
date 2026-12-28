import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { useEthUsd } from 'shared/hooks/use-eth-usd';
import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { earnKeys } from 'features/earn/query-keys';

import {
  getGGVAccountantContract,
  getGGVLensContract,
  getGGVVaultContract,
} from '../contracts';

import type { Address, PublicClient } from 'viem';

/** the account's GG shares; the withdraw form validates against the same cache */
export const ggvPositionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.ggv.position({ account: address })
      : earnKeys.ggv.position.all,
    queryFn: address
      ? async () => {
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
        }
      : skipToken,
  });

export const useGGVPosition = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && !!address;

  const query = useQuery({
    ...ggvPositionQueryOptions(publicClientMainnet, address),
    enabled: isDappActive,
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
