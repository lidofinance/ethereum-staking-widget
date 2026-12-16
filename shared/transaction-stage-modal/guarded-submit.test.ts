import { QueryClient } from '@tanstack/react-query';

import { BALANCE_READ_META } from 'modules/query';

import type { Config } from 'wagmi';

const state = vi.hoisted(() => ({
  walletChainId: 1,
  tracked: [] as { event: string; params: object }[],
}));

vi.mock('wagmi/actions', () => ({
  getConnection: () => ({ chainId: state.walletChainId }),
}));
vi.mock('@lidofinance/lido-app-ui', () => ({ toast: vi.fn() }));
vi.mock('utils/track-matomo-event', () => ({
  trackMatomoEvent: (event: string, params: object) =>
    state.tracked.push({ event, params }),
}));

import { runGuardedSubmit } from './guarded-submit';

const options = {
  name: 'stake',
  chainId: 1,
  wagmiConfig: {} as Config,
  queryClient: { invalidateQueries: vi.fn() } as unknown as QueryClient,
  startRun: () => () => {},
  analytics: {
    start: 'stakingStart',
    finish: 'stakingFinish',
    token: 'ETH',
    finishValue: 1.5,
  },
} as const;

describe('runGuardedSubmit analytics', () => {
  beforeEach(() => {
    state.walletChainId = 1;
    state.tracked.length = 0;
  });

  it('tracks the start, and the finish with its value once the run landed', async () => {
    await runGuardedSubmit(options, async () => ({ isSuccess: true }));
    expect(state.tracked).toEqual([
      { event: 'stakingStart', params: { chainId: 1, token: 'ETH' } },
      {
        event: 'stakingFinish',
        params: { chainId: 1, token: 'ETH', value: 1.5 },
      },
    ]);
  });

  it('tracks no finish for a run that did not land', async () => {
    await runGuardedSubmit(options, async () => ({ isSuccess: false }));
    expect(state.tracked.map(({ event }) => event)).toEqual(['stakingStart']);
  });

  it('tracks no finish when the wallet is on another chain', async () => {
    state.walletChainId = 10;
    const send = vi.fn(async () => ({ isSuccess: true }));
    await runGuardedSubmit(options, send);
    expect(send).not.toHaveBeenCalled();
    expect(state.tracked.map(({ event }) => event)).toEqual(['stakingStart']);
  });
});

describe('runGuardedSubmit refetch', () => {
  it('invalidates the balance reads and the keys it is given, even after a failed run', async () => {
    const queryClient = new QueryClient();
    const seed = (queryKey: unknown[], meta?: Record<string, unknown>) =>
      queryClient
        .getQueryCache()
        .build(queryClient, { queryKey, meta })
        .setData(0);
    seed(['balance', { chainId: 1 }]);
    seed(['feature', 'balance'], BALANCE_READ_META);
    seed(['feature', 'limit']);
    seed(['feature', 'rate']);

    await runGuardedSubmit(
      { ...options, queryClient, alsoRefetch: [['feature', 'limit']] },
      async () => ({ isSuccess: false }),
    );

    const invalidated = queryClient
      .getQueryCache()
      .findAll({ predicate: (query) => query.state.isInvalidated })
      .map((query) => query.queryKey);
    expect(invalidated).toEqual([
      ['balance', { chainId: 1 }],
      ['feature', 'balance'],
      ['feature', 'limit'],
    ]);
  });
});
