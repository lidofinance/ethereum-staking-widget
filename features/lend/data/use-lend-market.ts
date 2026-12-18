import { useEffect } from 'react';
import {
  useQueries,
  useQuery,
  type UseQueryResult,
} from '@tanstack/react-query';
import { usePublicClient } from 'wagmi';

import { config } from 'config';
import { useDappStatus } from 'modules/web3';

import {
  marketQueryOptions,
  marketScope,
  positionQueryOptions,
} from './queries';

const state = <T>(query: UseQueryResult<T>) => ({
  data: query.isEnabled && query.isSuccess ? query.data : undefined,
  isLoading: query.isLoading,
  refetch: query.refetch,
  isStale:
    query.fetchStatus === 'paused' || (query.isStale && !query.isFetching),
  isCurrent:
    query.isEnabled &&
    query.isSuccess &&
    !query.isStale &&
    query.fetchStatus === 'idle',
  error: query.error,
});

const scopeFor = (slug: string) =>
  marketScope(config.defaultChain, config.lendDeployment, slug);

export const useLendMarkets = (slugs: readonly string[]) => {
  const client = usePublicClient({ chainId: config.defaultChain });
  const markets = useQueries({
    queries: slugs.map((slug) => marketQueryOptions(client, scopeFor(slug))),
  });
  return markets.map(state);
};

export const useLendMarket = (slug: string) => {
  const client = usePublicClient({ chainId: config.defaultChain });
  const { address, isDappActive, walletChainId } = useDappStatus();
  const account =
    isDappActive && walletChainId === config.defaultChain ? address : undefined;
  const scope = scopeFor(slug);
  const result = useQuery(marketQueryOptions(client, scope));
  const market = state(result);
  const positionQuery = useQuery(
    positionQueryOptions(client, market.data, account),
  );
  const position = state(positionQuery);
  const pair = position.data;
  const { refetch, data: latestPair } = positionQuery;

  // A slow wallet read must finish even when the next block has already arrived.
  useEffect(() => {
    if (
      client &&
      account &&
      market.data &&
      latestPair?.snapshot !== market.data
    ) {
      void refetch({ cancelRefetch: false });
    }
  }, [client, account, market.data, latestPair, refetch]);

  const delayed =
    !!pair &&
    !!market.data &&
    market.data.blockNumber > pair.snapshot.blockNumber + 1n;
  const current = market.isCurrent && (!pair || pair.snapshot === market.data);
  return {
    market: {
      ...market,
      data: pair?.snapshot ?? market.data,
      isCurrent: current,
      isStale: market.isStale || delayed,
    },
    position: {
      ...position,
      data: pair?.position,
      isCurrent: current && position.isCurrent,
    },
  };
};
