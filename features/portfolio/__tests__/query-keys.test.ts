import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { portfolioKeys } from 'features/portfolio/query-keys';

const account = '0x0000000000000000000000000000000000000001';

const createCache = () => {
  const queryClient = new QueryClient();
  const { api, mainnet } = portfolioKeys.overview;
  queryClient.setQueryData(api.positions({ account }), 'positions');
  queryClient.setQueryData(api.rewards({ account }), 'rewards');
  queryClient.setQueryData(mainnet.balances({ account }), 'balances');
  queryClient.setQueryData(mainnet.earnPositions({ account }), 'earnPositions');
  queryClient.setQueryData(mainnet.mainTokens({ account }), 'mainTokens');
  queryClient.setQueryData(portfolioKeys.transactions({ account }), 'history');
  return queryClient;
};

const findData = (queryClient: QueryClient, queryKey: readonly unknown[]) =>
  queryClient.getQueriesData({ queryKey }).map(([, data]) => data);

describe('portfolio query keys', () => {
  it('lets the Overview refresh re-read every holding but not the history', () => {
    expect(findData(createCache(), portfolioKeys.overview.all)).toEqual([
      'positions',
      'rewards',
      'balances',
      'earnPositions',
      'mainTokens',
    ]);
  });

  it('spins the refresh for the portfolio API reads only', () => {
    expect(findData(createCache(), portfolioKeys.overview.api.all)).toEqual([
      'positions',
      'rewards',
    ]);
  });

  it('resets the history on its own', () => {
    expect(findData(createCache(), portfolioKeys.transactions.all)).toEqual([
      'history',
    ]);
  });
});
