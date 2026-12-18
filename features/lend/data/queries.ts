import { queryOptions, skipToken } from '@tanstack/react-query';
import type { Address, PublicClient } from 'viem';

import {
  STRATEGY_EAGER,
  STRATEGY_IMMUTABLE,
} from 'consts/react-query-strategies';
import { resolveLendDeployment } from 'modules/lend/deployments';
import {
  readLendMarket,
  readLendPosition,
  type MarketSnapshot,
} from 'modules/lend/reads';
import { verifyLendMarket } from 'modules/lend/verify-market';

import { lendKeys } from './query-keys';

export const marketScope = (
  chainId: number,
  deployment: string | undefined,
  slug: string,
) => {
  const market = resolveLendDeployment(chainId, deployment)?.markets.find(
    ({ id }) => id === slug,
  );
  return deployment && market
    ? { chainId, deployment, marketId: market.marketId, slug }
    : undefined;
};

const BLOCK_INTERVAL = 12_000;

export const marketQueryOptions = (
  client: PublicClient | undefined,
  scope: ReturnType<typeof marketScope>,
) =>
  queryOptions({
    ...STRATEGY_EAGER,
    queryKey: scope ? lendKeys.market(scope) : ['lend', 'disabled'],
    refetchInterval: BLOCK_INTERVAL,
    staleTime: BLOCK_INTERVAL,
    retry: false,
    queryFn:
      client && scope
        ? async ({ client: cache, signal }) => {
            const verified = await cache.query({
              ...STRATEGY_IMMUTABLE,
              queryKey: lendKeys.metadata(scope),
              queryFn: () =>
                verifyLendMarket(
                  client,
                  scope.chainId,
                  scope.deployment,
                  scope.slug,
                ),
              retry: false,
            });
            signal.throwIfAborted();
            return readLendMarket(client, verified, signal);
          }
        : skipToken,
  });

export const positionQueryOptions = (
  client: PublicClient | undefined,
  snapshot: MarketSnapshot | undefined,
  account: Address | undefined,
) =>
  queryOptions({
    ...STRATEGY_IMMUTABLE,
    queryKey:
      snapshot && account
        ? lendKeys.position(snapshot, account)
        : ['lend', 'disabled-position'],
    gcTime: 0,
    structuralSharing: false,
    retry: false,
    queryFn:
      client && snapshot && account
        ? async ({ signal }) => ({
            snapshot,
            position: await readLendPosition(client, snapshot, account, signal),
          })
        : skipToken,
  });
