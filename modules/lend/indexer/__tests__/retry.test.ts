import { z } from 'zod';

import { FetcherError } from 'utils/fetcherError';

import { shouldRetryLendIndexerRead } from '../retry';

const getShapeError = () => z.string().safeParse(1).error;

describe('shouldRetryLendIndexerRead', () => {
  it('does not repeat a response of another shape', () => {
    expect(shouldRetryLendIndexerRead(0, getShapeError())).toBe(false);
  });

  it('does not repeat a request the indexer refused', () => {
    expect(shouldRetryLendIndexerRead(0, new FetcherError('', 400))).toBe(
      false,
    );
    expect(shouldRetryLendIndexerRead(0, new FetcherError('', 404))).toBe(
      false,
    );
  });

  it('repeats a rate-limited request once', () => {
    const rateLimited = new FetcherError('', 429);

    expect(shouldRetryLendIndexerRead(0, rateLimited)).toBe(true);
    expect(shouldRetryLendIndexerRead(1, rateLimited)).toBe(false);
  });

  it('repeats a server or network failure twice', () => {
    expect(shouldRetryLendIndexerRead(1, new FetcherError('', 502))).toBe(true);
    expect(shouldRetryLendIndexerRead(2, new FetcherError('', 502))).toBe(
      false,
    );
    expect(
      shouldRetryLendIndexerRead(1, new TypeError('Failed to fetch')),
    ).toBe(true);
  });
});
