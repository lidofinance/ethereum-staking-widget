import { QueryClient } from '@tanstack/react-query';
import { zeroAddress } from 'viem';
import { describe, expect, it, vi } from 'vitest';

import { stakingKeys } from 'features/staking/query-keys';

import {
  createRouteRequester,
  routeWalletContextQueryOptions,
} from './context';

import type { FormRoute, FormRouteSpec } from './types';

type TestSpec = FormRouteSpec & {
  pair: { chainId: number };
  quote: { amountOut: bigint };
};

type TestWalletDeps = TestSpec['walletDeps'] & { chainId: number };

// a rate that moves on every read: 2, then 3...; so does the context
const createRoute = (keyInputs?: readonly unknown[]) => {
  let rate = 1n;
  const readRate = vi.fn(async () => ++rate);
  let balance = 0n;
  const readContext = vi.fn(async () => ++balance);
  const route = {
    id: 'test',
    publicRateQuery: ({ chainId }: { chainId: number }) => ({
      queryKey: ['test-rate', chainId],
      queryFn: readRate,
    }),
    quote: (rate: bigint, amount: bigint) => ({ amountOut: amount * rate }),
    walletContextQuery: () => ({ keyInputs, queryFn: readContext }),
  } as unknown as FormRoute<TestSpec>;
  return { route, readRate, readContext };
};

const buildWalletDeps = (pair: TestSpec['pair']): TestWalletDeps => ({
  ...pair,
  account: zeroAddress,
  isAA: false,
});

const createRequester = () => {
  const queryClient = new QueryClient();
  const requester = createRouteRequester<TestSpec>({
    form: 'test',
    queryClient,
    getWalletDeps: buildWalletDeps,
    getPublicDeps: (pair) => ({
      ...pair,
      queryClient,
      wagmiConfig: {} as never,
    }),
  });
  return requester;
};

describe('createRouteRequester.requestQuote', () => {
  it('quotes every amount on one read of the rate', async () => {
    const { route, readRate } = createRoute();
    const requester = createRequester();
    const pair = { chainId: 1 };

    await expect(requester.requestQuote(route, pair, 10n)).resolves.toEqual({
      amountOut: 20n,
    });
    await expect(requester.requestQuote(route, pair, 7n)).resolves.toEqual({
      amountOut: 14n,
    });
    expect(readRate).toHaveBeenCalledTimes(1);
  });

  it('re-reads the rate when fresh, and the cached quote follows it', async () => {
    const { route, readRate } = createRoute();
    const requester = createRequester();
    const pair = { chainId: 1 };

    await requester.requestQuote(route, pair, 10n);
    await expect(
      requester.requestQuote(route, pair, 10n, { fresh: true }),
    ).resolves.toEqual({ amountOut: 30n });
    expect(readRate).toHaveBeenCalledTimes(2);
    // what the UI shows now: the fresh rate
    await expect(requester.requestQuote(route, pair, 10n)).resolves.toEqual({
      amountOut: 30n,
    });
  });

  it('keeps one rate per chain', async () => {
    const { route, readRate } = createRoute();
    const requester = createRequester();

    await requester.requestQuote(route, { chainId: 1 }, 1n);
    await requester.requestQuote(route, { chainId: 10 }, 1n);
    expect(readRate).toHaveBeenCalledTimes(2);
  });
});

describe('route wallet context', () => {
  it('keys the context by the form, the route, the pair, the account and AA', () => {
    const { route } = createRoute();
    const pair = { chainId: 1 };
    const { queryKey } = routeWalletContextQueryOptions({
      form: 'test',
      route,
      pair,
      deps: buildWalletDeps(pair),
    });
    expect(queryKey).toEqual(
      stakingKeys.route.context({
        form: 'test',
        route: 'test',
        pair,
        account: zeroAddress,
        isAA: false,
        inputs: [],
      }),
    );
  });

  it("adds the route's own key inputs", () => {
    const { route } = createRoute([{ enabled: false }]);
    const pair = { chainId: 1 };
    const { queryKey } = routeWalletContextQueryOptions({
      form: 'test',
      route,
      pair,
      deps: buildWalletDeps(pair),
    });
    expect(queryKey[3].inputs).toEqual([{ enabled: false }]);
  });

  it('validates from the cache until the next poll, then reads anew', async () => {
    vi.useFakeTimers();
    try {
      const { route, readContext } = createRoute();
      const requester = createRequester();
      const pair = { chainId: 1 };
      const { refetchInterval } = routeWalletContextQueryOptions({
        form: 'test',
        route,
        pair,
        deps: buildWalletDeps(pair),
      });

      await expect(requester.request(route, pair)).resolves.toBe(1n);
      vi.advanceTimersByTime(refetchInterval - 1);
      await expect(requester.request(route, pair)).resolves.toBe(1n);
      vi.advanceTimersByTime(1);
      await expect(requester.request(route, pair)).resolves.toBe(2n);
      expect(readContext).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
