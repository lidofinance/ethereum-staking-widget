import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { combineSignals } from 'utils/standardFetcher';

import { lendKeys, type MarketScope } from './query-keys';

export const indexerDecimal = z.string().regex(/^\d+(?:\.\d+)?$/);

class RateLimitError extends Error {
  readonly delay: number;

  constructor(header: string | null) {
    super('Lend indexer rate limit');
    const value = header?.trim() ?? '';
    const delay = /^-?\d+(?:\.\d+)?$/.test(value)
      ? Number(value) * 1000
      : Date.parse(value) - Date.now();
    this.delay = Number.isNaN(delay)
      ? 5000
      : Math.min(30000, Math.max(0, delay));
  }
}

export const indexerQueryOptions = <T>(
  scope: MarketScope,
  resource: string,
  endpoint: URL,
  schema: z.ZodType<T>,
) => {
  const url = endpoint.href;
  return queryOptions({
    ...STRATEGY_LAZY,
    queryKey: lendKeys.indexer(scope, resource, url),
    queryFn: async ({ signal }) => {
      const response = await fetch(url, {
        signal: combineSignals([signal, AbortSignal.timeout(15000)]),
      });
      if (response.status === 429) {
        throw new RateLimitError(response.headers.get('Retry-After'));
      }
      if (!response.ok) throw new Error(`Lend indexer HTTP ${response.status}`);
      return schema.parse(await response.json());
    },
    retry: (count, error) => count === 0 && error instanceof RateLimitError,
    retryDelay: (_, error) =>
      error instanceof RateLimitError ? error.delay : 0,
  });
};
