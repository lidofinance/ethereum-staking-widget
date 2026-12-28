import { loadOrReload } from '../lazy-with-reload';

const NOT_SETTLED = Symbol('not settled');
const settleOrNot = <Result>(promise: Promise<Result>) =>
  Promise.race([
    promise,
    new Promise<typeof NOT_SETTLED>((resolve) =>
      setTimeout(() => resolve(NOT_SETTLED), 10),
    ),
  ]);

describe('loadOrReload', () => {
  it('gives what the chunk loads', async () => {
    const reloadFor = vi.fn();

    expect(await loadOrReload({ load: async () => 'chunk', reloadFor })).toBe(
      'chunk',
    );
    expect(reloadFor).not.toHaveBeenCalled();
  });

  it('never settles when the tab reloads for the error', async () => {
    const error = new TypeError('Failed to fetch dynamically imported module');
    const reloadFor = vi.fn(() => true);
    const result = loadOrReload({
      load: () => Promise.reject(error),
      reloadFor,
    });

    expect(await settleOrNot(result)).toBe(NOT_SETTLED);
    expect(reloadFor).toHaveBeenCalledWith(error);
  });

  it('throws the error when a reload cannot fix it', async () => {
    const error = new Error('broken module');

    await expect(
      loadOrReload({
        load: () => Promise.reject(error),
        reloadFor: () => false,
      }),
    ).rejects.toBe(error);
  });
});
