import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { zeroAddress } from 'viem';
import { describe, expect, it, vi } from 'vitest';

import { stakingKeys } from 'features/staking/query-keys';
import { readFreshPublicQuery } from 'modules/query';

import {
  createRouteRequester,
  routeStatusQueryOptions,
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

const createRequester = (queryClient = new QueryClient()) => {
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

describe('createRouteRequester.request', () => {
  const pair = { chainId: 1 };

  // a wallet context read whose answers are queued: an Error rejects
  const createContextRoute = (answers: unknown[]) => {
    const readContext = vi.fn(async () => {
      const answer = answers.shift();
      if (answer instanceof Error) throw answer;
      return answer;
    });
    const route = {
      id: 'test',
      walletContextQuery: () => ({ queryFn: readContext }),
    } as unknown as FormRoute<TestSpec>;
    return { route, readContext };
  };

  const contextQueryOptions = (route: FormRoute<TestSpec>) =>
    routeWalletContextQueryOptions({
      form: 'test',
      route,
      pair,
      deps: buildWalletDeps(pair),
    });

  // the browser's defaults: React Query retries 3 times there, not on a server
  const createBrowserQueryClient = () =>
    new QueryClient({ defaultOptions: { queries: { retry: 3 } } });

  // what a mounted form polls with
  const startPoll = (queryClient: QueryClient, route: FormRoute<TestSpec>) =>
    new QueryObserver(queryClient, contextQueryOptions(route)).subscribe(
      () => {},
    );

  it('joins the poll in flight', async () => {
    const queryClient = createBrowserQueryClient();
    const { route, readContext } = createContextRoute(['context']);
    const stopPoll = startPoll(queryClient, route);

    await expect(
      createRequester(queryClient).request(route, pair),
    ).resolves.toBe('context');
    expect(readContext).toHaveBeenCalledTimes(1);
    stopPoll();
  });

  it('fails with the poll it joined after its one read: the next poll is the retry', async () => {
    vi.useFakeTimers();
    try {
      const queryClient = createBrowserQueryClient();
      const failure = new Error('rpc');
      const { route, readContext } = createContextRoute([
        failure,
        failure,
        failure,
        failure,
      ]);
      const stopPoll = startPoll(queryClient, route);

      const request = createRequester(queryClient).request(route, pair);
      const settled = request.then(
        () => 'resolved',
        (error: unknown) => error,
      );
      // no retry delay passes
      await vi.advanceTimersByTimeAsync(0);
      await expect(Promise.race([settled, 'pending'])).resolves.toBe(failure);
      expect(readContext).toHaveBeenCalledTimes(1);
      // the observer sees the error, so the next read that works re-validates
      expect(
        queryClient.getQueryState(contextQueryOptions(route).queryKey)?.status,
      ).toBe('error');
      stopPoll();
      queryClient.clear();
    } finally {
      vi.useRealTimers();
    }
  });

  it('fails when its own read fails', async () => {
    const failure = new Error('rpc');
    const { route } = createContextRoute([failure]);

    await expect(createRequester().request(route, pair)).rejects.toBe(failure);
  });
});

describe('routeStatusQueryOptions', () => {
  it("fails a wallet context's fresh read with the poll it joined after one read", async () => {
    vi.useFakeTimers();
    try {
      const failure = new Error('rpc');
      const readStatus = vi.fn(async () => {
        throw failure;
      });
      const statusQuery = { queryKey: ['test-status'], queryFn: readStatus };
      // the browser's defaults: React Query retries 3 times there
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: 3 } },
      });
      const stopPoll = new QueryObserver(
        queryClient,
        routeStatusQueryOptions(statusQuery),
      ).subscribe(() => {});

      const settled = readFreshPublicQuery(queryClient, statusQuery).then(
        () => 'resolved',
        (error: unknown) => error,
      );
      // no retry delay passes
      await vi.advanceTimersByTimeAsync(0);
      await expect(Promise.race([settled, 'pending'])).resolves.toBe(failure);
      expect(readStatus).toHaveBeenCalledTimes(1);
      stopPoll();
      queryClient.clear();
    } finally {
      vi.useRealTimers();
    }
  });
});
