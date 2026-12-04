import type { QueryClient } from '@tanstack/react-query';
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
