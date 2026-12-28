import { skipToken, useQuery } from '@tanstack/react-query';
import { erc20Abi, type Address } from 'viem';
import invariant from 'tiny-invariant';

import { useMainnetOnlyWagmi } from 'modules/web3';
import { CHAINS } from 'consts/chains';
import { TOKENS } from 'consts/tokens';
import { config } from 'config';
import { getTokenAddress } from 'config/networks/token-address';
import { portfolioKeys } from 'features/portfolio/query-keys';

// read on Ethereum whatever chain the wallet is on
export const useMainnetTokenBalances = (address?: Address) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  return useQuery({
    queryKey: address
      ? portfolioKeys.overview.mainnet.balances({ account: address })
      : portfolioKeys.overview.mainnet.balances.all,
    enabled: !!publicClientMainnet,
    staleTime: config.PROVIDER_POLLING_INTERVAL,
    refetchInterval: config.PROVIDER_POLLING_INTERVAL,
    queryFn: address
      ? async () => {
          const stethAddress = getTokenAddress(CHAINS.Mainnet, TOKENS.steth);
          const wstethAddress = getTokenAddress(CHAINS.Mainnet, TOKENS.wsteth);
          invariant(
            stethAddress && wstethAddress,
            'Mainnet token addresses are not configured',
          );

          const [stethBalance, wstethBalance] = await Promise.all(
            [stethAddress, wstethAddress].map((tokenAddress) =>
              publicClientMainnet.readContract({
                address: tokenAddress,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [address],
              }),
            ),
          );
          return { steth: stethBalance, wsteth: wstethBalance };
        }
      : skipToken,
  });
};
