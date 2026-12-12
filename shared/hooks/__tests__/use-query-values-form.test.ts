const state = vi.hoisted(() => ({
  // set before each test
  searchParams: new URLSearchParams(),
  setSearchParams: vi.fn(),
}));

vi.mock('react-router', () => ({
  useSearchParams: () => [state.searchParams, state.setSearchParams],
}));

// No DOM runs in unit tests: the effect is applied on the hook call
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useEffect: (effect: () => void) => effect(),
}));

import {
  editQueryParams,
  useQueryParamsAmountForm,
  useQueryParamsTokenForm,
} from '../use-query-values-form';

// the URL the updater passed to setSearchParams produces
const writtenQuery = () => {
  const [updater] = state.setSearchParams.mock.calls[0];
  return updater(state.searchParams).toString();
};

type FormValues = { token: 'ETH' | 'wstETH' };

const TOKENS = { eth: 'ETH', wsteth: 'wstETH' } as const;

const useAppliedQuery = (token: string) => {
  state.searchParams = new URLSearchParams({ token, ref: 'x' });
  const setValue = vi.fn();
  useQueryParamsTokenForm<FormValues>({ setValue, tokens: TOKENS });
  return setValue;
};

describe('useQueryParamsTokenForm', () => {
  beforeEach(() => {
    state.setSearchParams.mockClear();
  });

  it('selects a known token, case-insensitively', () => {
    expect(useAppliedQuery('wstETH')).toHaveBeenCalledWith('token', 'wstETH');
    expect(useAppliedQuery('ETH')).toHaveBeenCalledWith('token', 'ETH');
  });

  it('ignores an unknown token', () => {
    expect(useAppliedQuery('usdc')).not.toHaveBeenCalled();
  });

  // The key is lowercased first, so only all-lowercase inherited names reach it
  it.each(['constructor', 'Constructor', '__proto__'])(
    'ignores the inherited key %s',
    (token) => {
      expect(useAppliedQuery(token)).not.toHaveBeenCalled();
    },
  );

  it('drops the param from the URL either way', async () => {
    useAppliedQuery('constructor');
    await Promise.resolve();
    expect(state.setSearchParams).toHaveBeenCalledTimes(1);
    expect(writtenQuery()).toBe('ref=x');
    expect(state.setSearchParams).toHaveBeenCalledWith(expect.any(Function), {
      replace: true,
      preventScrollReset: true,
    });
  });
});

describe('editQueryParams', () => {
  beforeEach(() => {
    state.setSearchParams.mockClear();
  });

  it('drops the params of one render in one replace', async () => {
    state.searchParams = new URLSearchParams('token=eth&amount=1&ref=x');
    useQueryParamsTokenForm<FormValues>({ setValue: vi.fn(), tokens: TOKENS });
    useQueryParamsAmountForm<{ amount: bigint | null }>({ setValue: vi.fn() });
    await Promise.resolve();
    expect(state.setSearchParams).toHaveBeenCalledTimes(1);
    expect(writtenQuery()).toBe('ref=x');
  });

  it('keeps a param set in the same render as a drop', async () => {
    state.searchParams = new URLSearchParams('amount=1&ref=x');
    useQueryParamsAmountForm<{ amount: bigint | null }>({ setValue: vi.fn() });
    editQueryParams(state.setSearchParams as never, {
      set: { faq: 'lido-risks' },
    });
    await Promise.resolve();
    expect(state.setSearchParams).toHaveBeenCalledTimes(1);
    expect(writtenQuery()).toBe('ref=x&faq=lido-risks');
  });
});
