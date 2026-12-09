const state = vi.hoisted(() => {
  // set by each test
  const query: Record<string, string | string[]> = {};
  return {
    query,
    push: vi.fn(() => Promise.resolve(true)),
    replace: vi.fn(() => Promise.resolve(true)),
  };
});

vi.mock('next/router', () => ({
  useRouter: () => ({
    query: state.query,
    pathname: '/[[...slug]]',
    push: state.push,
    replace: state.replace,
  }),
}));

// No DOM runs in unit tests: the hook is called as a function
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useCallback: <T>(callback: T) => callback,
}));

import { useModalRoutingState } from '../use-modal-routing-state';

const OPTIONS = { shallow: true, scroll: false };
const useWithQuery = (query: Record<string, string | string[]>) => {
  state.query = query;
  return useModalRoutingState('claim');
};

describe('useModalRoutingState', () => {
  beforeEach(() => {
    state.push.mockClear();
    state.replace.mockClear();
  });

  it('reads a bare key as open without a value', () => {
    expect(useWithQuery({ claim: '' })).toMatchObject({
      isOpen: true,
      value: undefined,
    });
  });

  it('reads the value', () => {
    expect(useWithQuery({ claim: 'x' })).toMatchObject({
      isOpen: true,
      value: 'x',
    });
  });

  it('is closed without the key, or with it repeated', () => {
    expect(useWithQuery({}).isOpen).toBe(false);
    expect(useWithQuery({ claim: ['a', 'b'] }).isOpen).toBe(false);
  });

  it('opens with a history entry, keeping the other params', () => {
    useWithQuery({ ref: 'r' }).open();
    expect(state.push).toHaveBeenCalledWith(
      { pathname: '/[[...slug]]', query: { ref: 'r', claim: '' } },
      undefined,
      OPTIONS,
    );
    expect(state.replace).not.toHaveBeenCalled();
  });

  it('swaps the value of an open one in place', () => {
    useWithQuery({ claim: 'a' }).open('b');
    expect(state.replace).toHaveBeenCalledWith(
      { pathname: '/[[...slug]]', query: { claim: 'b' } },
      undefined,
      OPTIONS,
    );
    expect(state.push).not.toHaveBeenCalled();
  });

  it('closes in place', () => {
    useWithQuery({ claim: '', ref: 'r' }).close();
    expect(state.replace).toHaveBeenCalledWith(
      { pathname: '/[[...slug]]', query: { ref: 'r' } },
      undefined,
      OPTIONS,
    );
    expect(state.push).not.toHaveBeenCalled();
  });
});
