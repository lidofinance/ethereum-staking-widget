import { renderToStaticMarkup } from 'react-dom/server';
import { skipToken } from '@tanstack/react-query';

import { getTokenAddress } from 'config/networks/token-address';
import { STRATEGY_LAZY } from 'modules/query';
import { TOKENS } from 'consts/tokens';
import { dexesKeys } from 'modules/dexes/query-keys';
import { FetcherError } from 'utils/fetcherError';

const state = vi.hoisted(() => ({
  options: undefined as any,
}));

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: (options: unknown) => {
    state.options = options;
    return {};
  },
}));
vi.mock('../../utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils')>()),
  getCowswapSellRate: vi.fn(async () => 1n),
}));

import { getCowswapSellRate } from '../../utils';
import { COWSWAP_RATE_MAX_RETRIES, useCowswapRate } from '../use-cowswap-rate';

const ETH_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';

// Runs the hook and returns the options passed to useQuery
const renderOptions = (chainId: number) => {
  const Probe = () => {
    useCowswapRate({
      chainId,
      sellToken: TOKENS.steth,
      buyToken: TOKENS.eth,
    });
    return null;
  };
  renderToStaticMarkup(<Probe />);
  return state.options;
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useCowswapRate', () => {
  it('is enabled on mainnet and puts the chain and pair into the query key', () => {
    const options = renderOptions(1);

    expect(options.enabled).toBe(true);
    expect(options.queryKey).toEqual(
      dexesKeys.cowswap.rate({
        chainId: 1,
        sellToken: TOKENS.steth,
        buyToken: TOKENS.eth,
      }),
    );
  });

  it('refetches on window focus, overriding the lazy strategy', () => {
    expect(STRATEGY_LAZY.refetchOnWindowFocus).toBe(false);
    expect(renderOptions(1).refetchOnWindowFocus).toBe(true);
  });

  it('quotes 1 stETH to ETH and passes the abort signal', async () => {
    const options = renderOptions(1);
    const { signal } = new AbortController();

    await options.queryFn({ signal });

    expect(getCowswapSellRate).toHaveBeenCalledWith({
      chainId: 1,
      sellToken: getTokenAddress(1, 'steth'),
      buyToken: ETH_ADDRESS,
      sellAmount: 10n ** 18n,
      signal,
    });
    expect(getTokenAddress(1, 'steth')).toBeTruthy();
  });

  it.each([560048, 17000])(
    'is disabled on chain %i that CoW API does not support',
    (chainId) => {
      expect(renderOptions(chainId).enabled).toBe(false);
    },
  );

  it('skips the quote on a CoW chain without a stETH address', () => {
    expect(getTokenAddress(42161, 'steth')).toBeUndefined();
    const options = renderOptions(42161);

    expect(options.queryFn).toBe(skipToken);
    expect(options.queryKey.at(-1)).toMatchObject({ chainId: 42161 });
  });

  describe('retry', () => {
    const retry = () => renderOptions(1).retry;

    it.each([400, 422])('does not retry a FetcherError %i', (status) => {
      expect(retry()(0, new FetcherError('rejected', status))).toBe(false);
    });

    it('retries a FetcherError 500, which a timeout produces', () => {
      expect(retry()(0, new FetcherError('timed out', 500))).toBe(true);
    });

    it('retries a network failure', () => {
      expect(retry()(0, new TypeError('Failed to fetch'))).toBe(true);
    });

    it('stops at the max retries', () => {
      const error = new TypeError('Failed to fetch');

      expect(retry()(COWSWAP_RATE_MAX_RETRIES - 1, error)).toBe(true);
      expect(retry()(COWSWAP_RATE_MAX_RETRIES, error)).toBe(false);
    });
  });
});
