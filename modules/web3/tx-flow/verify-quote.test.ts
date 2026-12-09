import { describe, expect, it } from 'vitest';

import { QuoteMismatchError } from '../utils/errors';
import { verifyQuote } from './verify-quote';

const quoted = (seen: bigint, fresh: bigint | Error) => ({
  quote: { amountOut: seen },
  refreshQuote: () =>
    fresh instanceof Error
      ? Promise.reject(fresh)
      : Promise.resolve({ amountOut: fresh, tag: 'fresh' }),
});

describe('verifyQuote', () => {
  it('stops on a fresh quote worse than the one shown', async () => {
    await expect(verifyQuote(quoted(100n, 99n))).rejects.toBeInstanceOf(
      QuoteMismatchError,
    );
  });

  it('returns the fresh quote when it is as good or better', async () => {
    await expect(verifyQuote(quoted(100n, 100n))).resolves.toEqual({
      amountOut: 100n,
      tag: 'fresh',
    });
    // the fresh one is what gets signed as the floor
    await expect(verifyQuote(quoted(100n, 101n))).resolves.toEqual({
      amountOut: 101n,
      tag: 'fresh',
    });
  });

  it('passes a failed re-read on', async () => {
    const failure = new Error('rpc down');
    await expect(verifyQuote(quoted(100n, failure))).rejects.toBe(failure);
  });
});
