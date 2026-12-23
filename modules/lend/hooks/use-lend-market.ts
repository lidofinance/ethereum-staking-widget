import { useMemo } from 'react';
import { skipToken, useQueries, useQuery } from '@tanstack/react-query';
import { usePublicClient } from 'wagmi';

import { config } from 'config';
import {
  STRATEGY_EAGER,
  publicQueryOptions,
  readPublicQuery,
  type PublicQuery,
} from 'modules/query';

import { getActiveLendDeployment } from '../active-deployment';
import { lendKeys } from '../query-keys';
import { readLendMarket, type LendMarketSnapshot } from '../reads/market';

import type { QueryClient } from '@tanstack/react-query';
import type { PublicClient } from 'viem';
import type { LendDeployment, LendMarket } from '../deployments';

/** what a market is read with: the client of its chain and its config */
export type LendMarketReadArgs = {
  publicClient: PublicClient;
  deployment: LendDeployment;
  market: LendMarket;
};

/** the market state; the position read takes its block from the same cache */
export const publicLendMarketQuery = ({
  publicClient,
  deployment,
  market,
}: LendMarketReadArgs): PublicQuery<LendMarketSnapshot> => ({
  queryKey: lendKeys.market({
    chainId: deployment.chainId,
    marketId: market.marketId,
  }),
  strategy: STRATEGY_EAGER,
  queryFn: () => readLendMarket(publicClient, deployment, market),
});

/**
 * The market state for a read pinned to its block. The market polls by
 * itself, so its last poll is taken and no market read starts here. After
 * a Lend transaction the market is stale, and then it is read again.
 */
export const readShownLendMarket = (
  queryClient: QueryClient,
  readArgs: LendMarketReadArgs,
) =>
  readPublicQuery(
    queryClient,
    publicLendMarketQuery(readArgs),
    STRATEGY_EAGER.refetchInterval,
  );

// undefined without a deployment on the default chain or for an unknown slug
export const useLendMarketReadArgs = (
  marketSlug: string,
): LendMarketReadArgs | undefined => {
  const publicClient = usePublicClient({ chainId: config.defaultChain });
  const deployment = getActiveLendDeployment();
  const market = deployment?.markets.find(({ id }) => id === marketSlug);
  // one object while its parts stay, so it can be a hook dependency
  return useMemo(
    () =>
      publicClient && deployment && market
        ? { publicClient, deployment, market }
        : undefined,
    [publicClient, deployment, market],
  );
};

/** every market of the active deployment, in its order */
export const useLendMarkets = () => {
  const publicClient = usePublicClient({ chainId: config.defaultChain });
  const deployment = getActiveLendDeployment();

  return useQueries({
    queries:
      publicClient && deployment
        ? deployment.markets.map((market) =>
            publicQueryOptions(
              publicLendMarketQuery({ publicClient, deployment, market }),
            ),
          )
        : [],
  });
};

export const useLendMarket = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);
  const marketQuery = readArgs ? publicLendMarketQuery(readArgs) : undefined;

  return useQuery({
    ...STRATEGY_EAGER,
    queryKey: marketQuery?.queryKey ?? lendKeys.market.all,
    queryFn: marketQuery?.queryFn ?? skipToken,
  });
};
