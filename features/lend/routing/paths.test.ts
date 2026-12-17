import { describe, expect, it } from 'vitest';

import { isPublishedLendPage, lendPath, parseLendPath } from './index';
import { LEND_MARKET_IDS } from './markets';

describe('Lend paths', () => {
  it.each(['catalog', ...LEND_MARKET_IDS] as const)(
    'recognises the closed page %s',
    (page) => {
      expect(parseLendPath(lendPath(page) + '/?product=lend#details')).toBe(
        page,
      );
      expect(isPublishedLendPage(page)).toBe(false);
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
