import { describe, expect, it } from 'vitest';

import { lendRouteMeta } from '../seo';
import { parseLendPath } from './index';
import { LEND_MARKET_IDS, lendPath, PUBLISHED_LEND_PAGES } from './pages';

describe('Lend paths', () => {
  it('creates metadata for every published path and no others', () => {
    expect(Object.keys(lendRouteMeta)).toEqual(
      PUBLISHED_LEND_PAGES.map(lendPath),
    );
  });

  it.each(['catalog', ...LEND_MARKET_IDS] as const)(
    'recognises the path of %s',
    (page) => {
      expect(parseLendPath(lendPath(page) + '/?product=lend#details')).toBe(
        page,
      );
    },
  );

  it.each([
    '/',
    '/lending',
    '/lend/markets',
    '/lend//markets/eth',
    '/lend/markets/ETH',
    '/lend/markets/usdc-jaaa',
    '/lend/markets/eth/extra',
    '/lend/markets/%65th',
    '/lend/markets/__proto__',
    '/swap?next=/lend',
  ])('does not recognise %s', (path) => {
    expect(parseLendPath(path)).toBeUndefined();
  });
});
