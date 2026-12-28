import { skipToken, useQuery } from '@tanstack/react-query';
import type { Address } from 'viem';

import { useMainnetOnlyWagmi } from 'modules/web3';
import { CHAINS } from 'consts/chains';
import { config } from 'config';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { useUsdcToUsd } from 'shared/hooks/use-usdc-to-usd';
import { readEarnVaultHoldings } from 'features/earn/vault-reads';
import { portfolioKeys } from 'features/portfolio/query-keys';

// Earn hooks need an active dapp chain; these read Ethereum from any chain
export const useMainnetEarnPositions = (address?: Address) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const earnBalancesQuery = useQuery({
    queryKey: address
      ? portfolioKeys.overview.mainnet.earnPositions({ account: address })
      : portfolioKeys.overview.mainnet.earnPositions.all,
    enabled: !!publicClientMainnet,
    staleTime: config.PROVIDER_POLLING_INTERVAL,
    refetchInterval: config.PROVIDER_POLLING_INTERVAL,
    queryFn: address
      ? () =>
          readEarnVaultHoldings({
            publicClient: publicClientMainnet,
            address,
          })
      : skipToken,
  });

  const earnethUsd = useWstethUsd(
    earnBalancesQuery.data?.earnethInWsteth,
    CHAINS.Mainnet,
  );
  const earnusdUsd = useUsdcToUsd(earnBalancesQuery.data?.earnusdInUsdc);

  return {
    earneth: earnBalancesQuery.data?.earneth,
    earnusd: earnBalancesQuery.data?.earnusd,
    earnethUsd: earnethUsd.usdAmount,
    earnusdUsd: earnusdUsd.usdAmount,
    isLoading: earnBalancesQuery.isLoading,
    // earnUSD is valued 1:1 in USDC, only earnETH waits for a price
    isPriceLoading: !!earnBalancesQuery.data?.earneth && earnethUsd.isLoading,
    isError: earnBalancesQuery.isError,
  };
};
