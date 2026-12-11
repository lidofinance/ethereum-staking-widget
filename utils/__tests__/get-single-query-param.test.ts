import { describe, expect, it } from 'vitest';

import { getSingleQueryParam } from '../get-single-query-param';

describe('getSingleQueryParam', () => {
  it('reads a param that is there once, bare or with a value', () => {
    expect(getSingleQueryParam(new URLSearchParams('ref=a'), 'ref')).toBe('a');
    expect(getSingleQueryParam(new URLSearchParams('claim'), 'claim')).toBe('');
  });

  it('is undefined for a missing or repeated param', () => {
    expect(getSingleQueryParam(new URLSearchParams(''), 'ref')).toBeUndefined();
    expect(
      getSingleQueryParam(new URLSearchParams('ref=a&ref=b'), 'ref'),
    ).toBeUndefined();
  });
});
