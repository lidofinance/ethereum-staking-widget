import { describe, expect, it } from 'vitest';

import { STAKE_PATHS, parseStakeSegments, toStakeSegments } from './stake-path';

describe('stake path', () => {
  it('maps the index to no segments and back', () => {
    expect(toStakeSegments('/')).toEqual([]);
    expect(parseStakeSegments(undefined)).toBe('/');
    expect(parseStakeSegments([])).toBe('/');
  });

  it('round-trips every known path', () => {
    STAKE_PATHS.forEach((path) => {
      expect(parseStakeSegments(toStakeSegments(path))).toBe(path);
    });
    expect(toStakeSegments('/stake/wrap')).toEqual(['stake', 'wrap']);
  });

  it('rejects unknown paths', () => {
    expect(parseStakeSegments(['stake'])).toBeNull();
    expect(parseStakeSegments(['wrap'])).toBeNull();
    expect(parseStakeSegments(['stake', 'unwrap'])).toBeNull();
    expect(parseStakeSegments(['stake', 'wrap', 'unwrap'])).toBeNull();
    expect(parseStakeSegments(['stake', 'faq'])).toBeNull();
    expect(parseStakeSegments(['', 'stake', 'wrap'])).toBeNull();
  });
});
