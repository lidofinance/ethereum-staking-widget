import { claimMissingChunkReload, isMissingChunkError } from '../missing-chunk';

const createStore = (initial: Record<string, string> = {}) => {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

describe('isMissingChunkError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://app.test/assets/page-abc.js',
    'error loading dynamically imported module: https://app.test/assets/page-abc.js',
    'Importing a module script failed.',
  ])('knows the browser message "%s"', (message) => {
    expect(isMissingChunkError(new TypeError(message))).toBe(true);
  });

  it('is false for another error and for a value that is not an error', () => {
    expect(isMissingChunkError(new Error('Failed to fetch'))).toBe(false);
    expect(
      isMissingChunkError('Failed to fetch dynamically imported module'),
    ).toBe(false);
    expect(isMissingChunkError(undefined)).toBe(false);
  });
});

describe('claimMissingChunkReload', () => {
  const NOW = 1_000_000;

  it('allows the first reload of a tab', () => {
    expect(claimMissingChunkReload(createStore(), NOW)).toBe(true);
  });

  it('refuses a second reload within the cooldown', () => {
    const store = createStore();
    claimMissingChunkReload(store, NOW);

    expect(claimMissingChunkReload(store, NOW + 59_999)).toBe(false);
  });

  it('allows a reload again after the cooldown, for the next deploy', () => {
    const store = createStore();
    claimMissingChunkReload(store, NOW);

    expect(claimMissingChunkReload(store, NOW + 60_000)).toBe(true);
    // the new reload starts its own cooldown
    expect(claimMissingChunkReload(store, NOW + 60_001)).toBe(false);
  });

  it('refuses when the storage cannot be used', () => {
    const blockedStore = {
      getItem: () => {
        throw new Error('storage is blocked');
      },
      setItem: () => undefined,
    };

    expect(claimMissingChunkReload(blockedStore, NOW)).toBe(false);
  });
});
