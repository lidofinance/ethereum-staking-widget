import {
  canReloadForMissingChunk,
  isMissingChunkError,
  markMissingChunkReload,
} from '../missing-chunk';

const NOW = 1_000_000;
const chunkError = new TypeError(
  'Failed to fetch dynamically imported module: https://app.test/assets/page-abc.js',
);

const createStore = () => {
  const items = new Map<string, string>();
  return () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
};

const canReload = (
  args: Partial<Parameters<typeof canReloadForMissingChunk>[0]> = {},
) =>
  canReloadForMissingChunk({
    error: chunkError,
    isOnline: true,
    getStore: createStore(),
    now: NOW,
    ...args,
  });

describe('isMissingChunkError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://app.test/assets/page-abc.js',
    'error loading dynamically imported module: https://app.test/assets/page-abc.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /assets/page-abc.css',
  ])('knows the message "%s"', (message) => {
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

describe('canReloadForMissingChunk', () => {
  it('allows the first reload of a tab', () => {
    expect(canReload()).toBe(true);
  });

  it('never reloads for another error', () => {
    expect(canReload({ error: new Error('render failed') })).toBe(false);
  });

  it('does not reload without a network', () => {
    expect(canReload({ isOnline: false })).toBe(false);
  });

  it('refuses a second reload within the cooldown', () => {
    const getStore = createStore();
    markMissingChunkReload(getStore, NOW);

    expect(canReload({ getStore, now: NOW + 59_999 })).toBe(false);
  });

  it('allows a reload again after the cooldown, for the next deploy', () => {
    const getStore = createStore();
    markMissingChunkReload(getStore, NOW);

    expect(canReload({ getStore, now: NOW + 60_000 })).toBe(true);
  });

  it('does not write the mark by itself', () => {
    const getStore = createStore();
    canReload({ getStore });

    expect(canReload({ getStore })).toBe(true);
  });

  it('refuses when the storage cannot be reached or read', () => {
    const blockedStore = () => {
      throw new Error('storage is blocked');
    };
    const unreadableStore = () => ({
      getItem: () => {
        throw new Error('storage is blocked');
      },
      setItem: () => undefined,
    });

    expect(canReload({ getStore: blockedStore })).toBe(false);
    expect(canReload({ getStore: unreadableStore })).toBe(false);
  });
});

describe('markMissingChunkReload', () => {
  it('says when the mark cannot be kept', () => {
    const readOnlyStore = () => ({
      getItem: () => null,
      setItem: () => {
        throw new Error('quota exceeded');
      },
    });

    expect(markMissingChunkReload(readOnlyStore, NOW)).toBe(false);
    expect(markMissingChunkReload(createStore(), NOW)).toBe(true);
  });
});
