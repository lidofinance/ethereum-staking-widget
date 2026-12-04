import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { createRouteRequester } from './context';
import type { FormRoute, FormRouteSpec } from './types';

type TestSpec = FormRouteSpec & {
  pair: { chainId: number };
  quote: { amountOut: bigint };
};

// a rate that moves on every read: 2, then 3...
const createRoute = () => {
  let rate = 1n;
  const readRate = vi.fn(async () => ++rate);
  const route = {
    id: 'test',
    publicRateQuery: ({ chainId }: { chainId: number }) => ({
      queryKey: ['test-rate', chainId],
      queryFn: readRate,
    }),
    quote: (rate: bigint, amount: bigint) => ({ amountOut: amount * rate }),
  } as unknown as FormRoute<TestSpec>;
  return { route, readRate };
};

const createRequester = () => {
  const queryClient = new QueryClient();
  const requester = createRouteRequester<TestSpec>({
    form: 'test',
    queryClient,
    getWalletDeps: (pair) => pair,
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
