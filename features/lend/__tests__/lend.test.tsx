import { renderToStaticMarkup } from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { StaticRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { makeLendPolicy } from 'shared/test-utils/lend-policy';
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
import { ManifestEntrySchema } from 'config/external-config/validate';
import { prerender } from 'scripts/prerender';
import { ROUTE_META, sitemapXml } from 'shared/seo';

import LendPage from '../lend-page';

const redirect = vi.hoisted(() => ({
  navigate: vi.fn(),
  effect: undefined as (() => void) | undefined,
}));
vi.mock('react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router')>()),
  useNavigate: () => redirect.navigate,
}));
vi.mock('shared/components/layout-effect-ssr-delayed', () => ({
  LayoutEffectSsrDelayed: ({ effect }: { effect: () => void }) => {
    redirect.effect = effect;
    return null;
  },
}));
vi.mock(
  'config/external-config',
  () => import('config/external-config/disabled-path'),
);
vi.mock('../routing/pages', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../routing/pages')>()),
  PUBLISHED_LEND_PAGES: ['catalog', 'eth'],
}));
vi.mock('../catalog', () => ({ Catalog: () => 'Catalog' }));
vi.mock('../market-page', () => ({ MarketPage: () => 'ETH screen' }));
vi.mock('../../../app/routes/not-found', () => ({
  default: () => '404',
}));
vi.mock('modules/web3', () => ({
  useIsLedgerLive: () => false,
  useDappStatus: () => ({ chainId: 1 }),
}));
vi.mock('shared/components/loader', () => ({ Loader: () => 'Loading' }));
vi.mock('config', () => ({
  config: { defaultChain: 1 },
  useConfig: () => ({ externalConfig: currentConfig }),
}));

const internal = makeLendPolicy();
const getConfig = ({ isPending = false } = {}) => ({
  fetchMeta: { isPending },
  products: ManifestEntrySchema.parse({
    leastSafeVersion: '1.0.0',
    config: {
      products: {
        lend: { disabled: false, internal: isPending ? undefined : internal },
        swap: { disabled: false },
      },
    },
  }).config.products,
});

let currentConfig: RouteConfig;
const renderPage = (location: string, config: RouteConfig = getConfig()) => {
  redirect.navigate.mockClear();
  currentConfig = config;
  const markup = renderToStaticMarkup(
    <HelmetProvider>
      <StaticRouter location={location}>
        <LendPage />
      </StaticRouter>
    </HelmetProvider>,
  );
  redirect.effect?.();
  redirect.effect = undefined;
  return markup;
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
    const pending = getConfig({ isPending: true });
    expect(fromQuery(search, pending)).toBe('/lend');
    expect(fromQuery(search)).toBe('/lend');
    expect(fromQuery(search, { products: pending.products })).toBe('/swap');
  });

  it('defers a disabled product redirect until the first fetch resolves', () => {
    const path = '/lend/markets/eth';
    const pending = getConfig({ isPending: true });
    pending.products.lend.disabled = true;
    expect(isRouteDisabled(path, pending)).toBe(false);
    expect(renderPage(path, pending)).toBe('Loading');
    expect(isRouteDisabled(path, { products: pending.products })).toBe(true);
    expect(renderPage(path)).toContain('ETH screen');
  });

  it('redirects a hidden catalog to the next product while keeping direct market links', () => {
    const query = '?product=lend&product=swap&ref=abc';
    expect(renderPage('/lend' + query, getConfig({ isPending: true }))).toBe(
      'Loading',
    );
    expect(redirect.navigate).not.toHaveBeenCalled();

    const config = getConfig();
    config.products.lend.internal = { ...internal, hideCatalog: true };
    expect(renderPage('/lend' + query, config)).toBe('');
    expect(redirect.navigate).toHaveBeenCalledWith({
      pathname: '/swap',
      search: 'ref=abc&product=lend%2Cswap',
    });

    expect(renderPage('/lend/markets/eth' + query, config)).toContain(
      'ETH screen',
    );
    expect(redirect.navigate).not.toHaveBeenCalled();
  });

  it('redirects blocked markets without exposing the screen', () => {
    const path = '/lend/markets/eth';
    const config = getConfig();
    config.products.lend.internal = undefined;
    expect(isRouteDisabled(path, config)).toBe(false);
    expect(renderPage(path, config)).toBe('');
    expect(redirect.navigate).toHaveBeenCalledWith({
      pathname: '/',
      search: '',
    });
    config.products.lend.internal = { ...internal, disabledMarkets: ['eth'] };
    expect(renderPage('/lend', config)).toContain('Catalog');
    expect(renderPage(path + '?product=lend', config)).toBe('');
    expect(redirect.navigate).toHaveBeenCalledWith({
      pathname: '/lend',
      search: 'product=lend',
    });
  });

  it.each([
    ['/lend', 'Catalog'],
    ['/lend/markets/eth/?product=lend&product=stake', 'ETH screen'],
    ['/lend/markets/other', '404'],
    ['/lend/markets/usdc-dejaaa', '404'],
  ])('renders %s as %s', (path, expected) => {
    expect(renderPage(path)).toContain(expected);
  });

  it('generates only the exact pages with static text and shared preview tags', async () => {
    expect(
      Object.keys(ROUTE_META).filter((path) => path.startsWith('/lend')),
    ).toEqual(['/lend', '/lend/markets/eth']);
    expect(sitemapXml()).toContain('/lend/markets/eth</loc>');
    expect(sitemapXml()).not.toContain('usdc-dejaaa');
    const page = await prerender({ url: '/lend/markets/eth' });
    const { title, description } = ROUTE_META['/lend/markets/eth'];
    expect(page.head.title).toBe(title);
    expect(page.html).toContain(`<h1>${title}</h1>`);
    expect(page.html).toContain(`<p>${description}</p>`);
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
