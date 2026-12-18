import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { zeroHash } from 'viem';
import { z } from 'zod';

import { indexerDecimal, indexerQueryOptions } from '../indexer';

const scope = {
  chainId: 560048,
  deployment: 'hoodi-testnet',
  marketId: zeroHash,
};
const url = new URL('https://indexer.test/api/markets/' + scope.marketId);
const options = indexerQueryOptions(
  scope,
  'assets',
  url,
  z.object({ assets: indexerDecimal.nullable() }),
);
const request = vi.fn<typeof fetch>();
const cache = new QueryClient();

beforeEach(() => {
  vi.stubGlobal('fetch', request);
});

afterEach(() => {
  cache.clear();
  request.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('keys indexer data by deployment, asset, period, paging and filters', () => {
  const keys = [
    '?asset=eth',
    '?asset=eth&from=1',
    '?limit=10&offset=0',
    '?limit=10&offset=10',
    '?limit=10&offset=10&type=Borrow',
  ].map(
    (query) =>
      indexerQueryOptions(scope, 'price', new URL(query, url), indexerDecimal)
        .queryKey,
  );
  expect(new Set(keys.map((key) => JSON.stringify(key))).size).toBe(
    keys.length,
  );
});

it('validates each resource separately when the URL is shared', async () => {
  const balance = indexerQueryOptions(
    scope,
    'balance',
    url,
    z.object({ balance: indexerDecimal }),
  );
  request
    .mockResolvedValueOnce(Response.json({ assets: '5' }))
    .mockResolvedValueOnce(Response.json({ assets: '5' }));
  expect(await cache.query(options)).toEqual({ assets: '5' });
  await expect(cache.query(balance)).rejects.toThrow(z.ZodError);
  expect(request).toHaveBeenCalledTimes(2);
});

it.each([null, '0', '9007199254740993.00001'])(
  'keeps %j intact',
  async (assets) => {
    request.mockResolvedValueOnce(Response.json({ assets }));
    expect(await cache.query(options)).toEqual({ assets });
  },
);

it.each([
  {},
  { assets: 1 },
  { assets: '1.' },
  { assets: '-1' },
  { assets: '1e2' },
  { assets: ' 2' },
])('rejects invalid HTTP 200 fields %j', async (data) => {
  request.mockResolvedValueOnce(Response.json(data));
  await expect(cache.query(options)).rejects.toThrow();
  expect(request).toHaveBeenCalledTimes(1);
});

it('reports a refetch failure after a valid response and never retries a 400 or bad JSON', async () => {
  request
    .mockResolvedValueOnce(Response.json({ assets: '1' }))
    .mockResolvedValueOnce(new Response('{'))
    .mockResolvedValueOnce(new Response(null, { status: 400 }));
  const observer = new QueryObserver(cache, options);
  expect((await observer.refetch()).status).toBe('success');
  expect((await observer.refetch()).isRefetchError).toBe(true);
  expect((await observer.refetch()).error?.message).toContain('400');
  expect(request).toHaveBeenCalledTimes(3);
});

it.each([
  ['', 5000],
  ['err', 5000],
  ['2', 2000],
  ['1.5', 1500],
  ['100', 30000],
  ['Thu, 01 Jan 1970 00:00:09 GMT', 9000],
] as const)('respects Retry-After %s exactly once', async (header, ms) => {
  vi.useFakeTimers({ now: 0 });
  request.mockResolvedValue(
    new Response(null, { status: 429, headers: { 'Retry-After': header } }),
  );
  const result = expect(cache.query(options)).rejects.toThrow('rate limit');
  await vi.advanceTimersByTimeAsync(ms - 1);
  expect(request).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(ms);
  await result;
  expect(request).toHaveBeenCalledTimes(2);
});

it('aborts HTTP on unmount', async () => {
  request.mockImplementationOnce(() => new Promise(() => {}));
  const stop = new QueryObserver(cache, options).subscribe(() => {});
  const signal = request.mock.calls[0][1]?.signal;
  expect(signal?.aborted).toBe(false);
  stop();
  expect(signal?.aborted).toBe(true);
});

it('rejects network failures and timeouts without retrying', async () => {
  request.mockRejectedValueOnce(new TypeError('network'));
  await expect(cache.query(options)).rejects.toThrow('network');
  const timeout = new AbortController();
  const clock = vi
    .spyOn(AbortSignal, 'timeout')
    .mockReturnValue(timeout.signal);
  try {
    request.mockImplementationOnce(
      (_, init) =>
        new Promise((_, reject) => {
          const signal = init?.signal;
          signal?.addEventListener('abort', () => reject(signal.reason));
        }),
    );
    const result = expect(cache.query(options)).rejects.toThrow('timeout');
    timeout.abort(new Error('timeout'));
    await result;
    expect(clock).toHaveBeenCalledWith(15000);
    expect(request).toHaveBeenCalledTimes(2);
  } finally {
    clock.mockRestore();
  }
});
