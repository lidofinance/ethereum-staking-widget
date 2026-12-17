import { renderToStaticMarkup } from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { createMemoryRouter, StaticRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { makeLendPolicy } from 'features/lend/access/__tests__/fixtures';

import {
  applyDisabledProducts,
  getDisabledProducts,
  getHomePath,
  parseProductsUrlState,
  toProductQuery,
} from 'config/external-config/products';
import {
  isRouteDisabled,
  type RouteConfig,
} from 'config/external-config/disabled-path';
import { getLocalFallbackManifest } from 'config/external-config/utils';
import { prerender } from 'scripts/prerender';
import { ROUTE_META, sitemapXml } from 'shared/seo';

import LendPage from '../routes/lend';
import { stripTrailingSlashLoader } from '../trailing-slash';

vi.mock('features/lend/routing/pages', () => ({
  PUBLISHED_LEND_PAGES: ['catalog', 'eth'],
}));
vi.mock('features/lend/screens', () => ({
  lendScreens: { catalog: () => 'Catalog', eth: () => 'ETH screen' },
}));
vi.mock('../routes/not-found', () => ({ default: () => '404' }));
vi.mock('config', () => ({
  config: { defaultChain: 1 },
  useConfig: () => ({ externalConfig: getConfig() }),
}));

const internal = makeLendPolicy();
const fallback = getLocalFallbackManifest()['1'];
if (!fallback) throw new Error('Missing mainnet manifest');

const getConfig = () => ({
  fetchMeta: { isPending: false },
  products: {
    ...fallback.config.products,
    lend: { disabled: false, showNew: false, internal },
  },
});

const getPendingConfig = () => {
  const { products } = getConfig();
  return {
    products: {
      ...products,
      swap: { ...products.swap, disabled: false },
      lend: { ...products.lend, internal: undefined },
    },
    fetchMeta: { isPending: true },
  };
};

const fromQuery = (search: string, config: RouteConfig = getConfig()) => {
  const entries = [...new URLSearchParams(search)];
  const state = parseProductsUrlState(entries);
  const query = toProductQuery(entries);
  expect(parseProductsUrlState(Object.entries(query))).toEqual(state);
  const off = getDisabledProducts(state, config, {
    earn: false,
    swap: false,
    portfolio: false,
    lend: false,
  });
  const effective = applyDisabledProducts(config, off);
  const home = getHomePath(state, effective);
  expect(isRouteDisabled(home, effective)).toBe(false);
  return home;
};

describe('a build with catalog and ETH pages', () => {
  it('respects product order, repeated restrictions and a hidden catalog', () => {
    expect(fromQuery('product=lend')).toBe('/lend');
    expect(fromQuery('product=lend&product=stake')).toBe('/lend');
    expect(fromQuery('product=lend&lend=on&lend=disabled')).toBe('/');
    expect(fromQuery('product=lend&product=stake&lend=disabled')).toBe('/');
    const config = getConfig();
    config.products.lend.internal = { ...internal, hideCatalog: true };
    expect(fromQuery('product=lend', config)).toBe('/');
  });

  it('preserves Lend priority until the policy resolves or fails', () => {
    const search = 'product=lend&product=swap';
    const pending = getPendingConfig();
    expect(fromQuery(search, pending)).toBe('/lend');
    expect(fromQuery(search)).toBe('/lend');
    expect(fromQuery(search, { products: pending.products })).toBe('/swap');
  });

  it('retains the requested URL until the policy arrives', () => {
    const pending = getPendingConfig();
    expect(isRouteDisabled('/lend/markets/eth', pending)).toBe(false);
    expect(isRouteDisabled('/lend/markets/eth', getConfig())).toBe(false);
    expect(
      isRouteDisabled('/lend/markets/eth', { products: pending.products }),
    ).toBe(true);
    expect(isRouteDisabled('/lend/markets/unknown', pending)).toBe(false);
  });

  it('renders only published screens and preserves history and query', async () => {
    const router = createMemoryRouter(
      [
        {
          path: 'lend/*',
          Component: LendPage,
          loader: stripTrailingSlashLoader,
        },
      ],
      {
        initialEntries: [
          '/lend',
          '/lend/markets/eth/?product=lend&product=stake',
        ],
      },
    );
    const render = () =>
      renderToStaticMarkup(
        <HelmetProvider>
          <StaticRouter location={router.state.location}>
            <LendPage />
          </StaticRouter>
        </HelmetProvider>,
      );
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.location.pathname).toBe('/lend/markets/eth');
      expect(router.state.location.search).toBe('?product=lend&product=stake');
      expect(render()).toBe('ETH screen');
      await router.navigate(-1);
      await vi.waitFor(() =>
        expect(router.state.navigation.state).toBe('idle'),
      );
      expect(render()).toBe('Catalog');
      await router.navigate(1);
      await vi.waitFor(() =>
        expect(router.state.navigation.state).toBe('idle'),
      );
      expect(render()).toBe('ETH screen');
      for (const id of ['other', 'usdc-dejaaa']) {
        await router.navigate('/lend/markets/' + id);
        expect(render()).toBe('404');
      }
    } finally {
      router.dispose();
    }
  });

  it('generates only the exact pages with static text and shared preview tags', async () => {
    expect(
      Object.keys(ROUTE_META).filter((path) => path.startsWith('/lend')),
    ).toEqual(['/lend', '/lend/markets/eth']);
    expect(sitemapXml()).toContain('/lend/markets/eth</loc>');
    expect(sitemapXml()).not.toContain('usdc-dejaaa');
    const page = await prerender({ url: '/lend/markets/eth' });
    expect(page.head.title).toBe('ETH market | Lido Lend');
    expect(page.html).toContain('<h1>ETH market | Lido Lend</h1>');
    expect(page.html).toContain('<p>On-chain lending');
    expect(page.html).not.toMatch(/<form|<h3>/);
    expect([...page.head.elements]).toContainEqual({
      type: 'link',
      props: { rel: 'canonical', href: '__PUBLIC_ORIGIN__/lend/markets/eth' },
    });
    expect([...page.head.elements]).toContainEqual({
      type: 'meta',
      props: { property: 'og:title', content: page.head.title },
    });
  });
});
