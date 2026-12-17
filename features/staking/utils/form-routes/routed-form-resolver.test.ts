import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { createFormControl } from 'react-hook-form';
import { zeroAddress } from 'viem';
import { z } from 'zod';

import { DATA_UNAVAILABLE_ERROR } from 'shared/hook-form';

import {
  createRouteRequester,
  routeWalletContextQueryOptions,
} from './context';
import { buildRoutedFormResolver } from './routed-form-resolver';

import type { FormRouting } from './routing';
import type { FormRoute, FormRouteSpec } from './types';

type TestSpec = FormRouteSpec & { pair: { chainId: number } };
type TestValues = { amount: bigint | null; chainId: number };

const READ_MS = 1_000;
const pair = { chainId: 1 };
const deps = { ...pair, account: zeroAddress, isAA: false };

// a routed form whose context read takes READ_MS, failing once `isFailing`
const createRoutedForm = () => {
  const read = { isFailing: false };
  const readContext = vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, READ_MS));
    if (read.isFailing) throw new Error('rpc');
    return { balance: 10n };
  });
  const route = {
    id: 'test',
    walletContextQuery: () => ({ queryFn: readContext }),
    getSchema: () => z.object({ amount: z.bigint() }),
  } as unknown as FormRoute<TestSpec>;

  // the browser's defaults: React Query retries 3 times there
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: 3 } },
  });
  const requester = createRouteRequester<TestSpec>({
    form: 'test',
    queryClient,
    getWalletDeps: () => deps,
    getPublicDeps: (pair) => ({
      ...pair,
      queryClient,
      wagmiConfig: {} as never,
    }),
  });
  const routing = {
    name: 'test',
    toPair: () => pair,
    resolve: () => route,
    blockedReasonOf: () => undefined,
    getWalletDeps: () => deps,
    requester,
  } as unknown as FormRouting<TestSpec>;

  const form = createFormControl<TestValues, { routing: typeof routing }>({
    defaultValues: { amount: null, chainId: 1 },
    mode: 'onChange',
    context: { routing },
    resolver: buildRoutedFormResolver<
      TestValues,
      TestValues & TestSpec['values'],
      TestSpec
    >({
      routing: { name: 'test' },
      fallbackField: 'amount',
      schema: z.object({ amount: z.bigint(), chainId: z.number() }),
    }),
  });
  // what the submit button reads
  const state: { isValidating?: boolean } = {};
  form.subscribe({
    formState: { isValidating: true },
    callback: ({ isValidating }) => {
      state.isValidating = isValidating;
    },
  });
  const { onChange } = form.register('amount');
  const typeAmount = (value: bigint) =>
    void onChange({ target: { name: 'amount', value }, type: 'change' });

  const contextOptions = routeWalletContextQueryOptions({
    form: 'test',
    route,
    pair,
    deps,
  });
  const poll = new QueryObserver(queryClient, contextOptions);
  return {
    form,
    read,
    readContext,
    contextOptions,
    poll,
    state,
    typeAmount,
    queryClient,
  };
};

describe('buildRoutedFormResolver with a polled route context', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a keystroke during a failing poll validates for one read, then reports data unavailable', async () => {
    const {
      form,
      read,
      readContext,
      contextOptions,
      poll,
      state,
      typeAmount,
      queryClient,
    } = createRoutedForm();
    const stopPoll = poll.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(READ_MS);
    expect(poll.getCurrentResult().status).toBe('success');

    // the next poll fails; a server runs no poll timers, so it starts by hand
    await vi.advanceTimersByTimeAsync(contextOptions.refetchInterval);
    read.isFailing = true;
    void poll.refetch();
    typeAmount(1n);
    await vi.advanceTimersByTimeAsync(READ_MS / 2);
    expect(state.isValidating).toBe(true);

    await vi.advanceTimersByTimeAsync(READ_MS / 2);
    expect(state.isValidating).toBe(false);
    expect(form.getFieldState('amount').error?.type).toBe(
      DATA_UNAVAILABLE_ERROR,
    );
    expect(readContext).toHaveBeenCalledTimes(2);
    stopPoll();
    queryClient.clear();
  });
});
