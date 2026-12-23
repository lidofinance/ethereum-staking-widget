import { APP_SHELL_ROUTES } from 'shared/app-shell-routes';
import { ROUTE_META } from 'shared/seo';

import { LEND_MARKET_IDS, lendPath } from '../routing/pages';
import { getLendPageMeta, lendAppShellPaths, lendRouteMeta } from '../seo';

describe('Lend page metadata', () => {
  it('prerenders the catalog and the mainnet market only', () => {
    expect(Object.keys(lendRouteMeta)).toEqual(['/lend', '/lend/markets/eth']);
    expect(ROUTE_META['/lend/markets/eth']).toEqual(getLendPageMeta('eth'));
    expect(ROUTE_META['/lend/markets/usdc-dejaaa']).toBeUndefined();
  });

  it('serves the testnet markets from the catalog page', () => {
    expect(lendAppShellPaths).toEqual([
      '/lend/markets/usdc-dejaaa',
      '/lend/markets/usdc-dejtrsy',
    ]);
    for (const path of lendAppShellPaths) {
      expect(APP_SHELL_ROUTES).toContainEqual({
        pattern: path,
        shell: '/lend',
      });
    }
  });

  it('gives every page its HTML or a shell', () => {
    const servedPaths = [...Object.keys(lendRouteMeta), ...lendAppShellPaths];
    expect(servedPaths.sort()).toEqual(
      ['catalog' as const, ...LEND_MARKET_IDS].map(lendPath).sort(),
    );
  });
});
