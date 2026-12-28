const state = vi.hoisted(() => ({
  // set by each test
  searchParams: new URLSearchParams(),
  setSearchParams: vi.fn(),
}));

vi.mock('react-router', () => ({
  useSearchParams: () => [state.searchParams, state.setSearchParams],
}));

// No DOM runs in unit tests: the hook is called as a function
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useCallback: <T>(callback: T) => callback,
}));

import { useModalRoutingState } from '../use-modal-routing-state';

const OPTIONS = { preventScrollReset: true };
const useWithQuery = (search: string) => {
  state.searchParams = new URLSearchParams(search);
  return useModalRoutingState('claim');
};

// the URL the updater passed to setSearchParams produces
const writtenQuery = () => {
  const [updater] = state.setSearchParams.mock.calls[0];
  return updater(state.searchParams).toString();
};

describe('useModalRoutingState', () => {
  beforeEach(() => {
    state.setSearchParams.mockClear();
  });

  it('reads a bare key as open without a value', () => {
    expect(useWithQuery('claim')).toMatchObject({
      isOpen: true,
      value: undefined,
    });
  });

  it('reads the value', () => {
    expect(useWithQuery('claim=x')).toMatchObject({
      isOpen: true,
      value: 'x',
    });
  });

  it('is closed without the key, or with it repeated', () => {
    expect(useWithQuery('').isOpen).toBe(false);
    expect(useWithQuery('claim=a&claim=b').isOpen).toBe(false);
  });

  it('opens with a history entry, keeping the other params', () => {
    useWithQuery('ref=r').open();
    expect(state.setSearchParams).toHaveBeenCalledWith(expect.any(Function), {
      ...OPTIONS,
      replace: false,
    });
    expect(writtenQuery()).toBe('ref=r&claim=');
  });

  it('swaps the value of an open one in place', () => {
    useWithQuery('claim=a').open('b');
    expect(state.setSearchParams).toHaveBeenCalledWith(expect.any(Function), {
      ...OPTIONS,
      replace: true,
    });
    expect(writtenQuery()).toBe('claim=b');
  });

  it('closes in place', () => {
    useWithQuery('claim&ref=r').close();
    expect(state.setSearchParams).toHaveBeenCalledWith(expect.any(Function), {
      ...OPTIONS,
      replace: true,
    });
    expect(writtenQuery()).toBe('ref=r');
  });
});
