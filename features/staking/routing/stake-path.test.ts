import { describe, expect, it } from 'vitest';

import { toManifestRoute } from 'config/external-config/disabled-path';

import {
  STAKE_PAGES,
  STAKE_PATHS,
  parseStakeSegments,
  toStakeSegments,
} from './stake-path';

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

describe('stake pages and the manifest', () => {
  // the page guard reads manifestPage, nav and links the alias: they agree
  it('alias every page to its manifest page', () => {
    STAKE_PATHS.forEach((path) => {
      expect(toManifestRoute(path)).toBe(STAKE_PAGES[path].manifestPage);
    });
  });
});
