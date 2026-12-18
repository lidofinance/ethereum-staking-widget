import type { Address, Hash } from 'viem';

import type { MarketSnapshot } from 'modules/lend/reads';

export type MarketScope = {
  chainId: number;
  deployment: string;
  marketId: Hash;
};

const context = ({ chainId, deployment, marketId }: MarketScope) =>
  [chainId, deployment, marketId] as const;

const market = (scope: MarketScope) =>
  ['lend', 'market', ...context(scope)] as const;

export const lendKeys = {
  geo: ['lend', 'geo'] as const,
  screening: (account?: Address) => ['lend', 'screening', account] as const,
  metadata: (scope: MarketScope) =>
    ['lend', 'metadata', ...context(scope)] as const,
  market,
  position: (snapshot: MarketSnapshot, account: Address) =>
    [
      ...market({
        chainId: snapshot.chainId,
        deployment: snapshot.deployment,
        marketId: snapshot.market.marketId,
      }),
      'position',
      account.toLowerCase(),
      snapshot.priceError,
      !!snapshot.rates,
    ] as const,
  indexer: (scope: MarketScope, resource: string, url: string) =>
    ['lend', 'indexer', ...context(scope), resource, url] as const,
};
