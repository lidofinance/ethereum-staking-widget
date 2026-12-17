import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  EARN_LEGACY_VAULTS,
  EARN_VAULTS,
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
} from 'features/earn/consts';
import { STAKE_PATHS } from 'features/staking/routing/stake-path';
import { APP_SHELL_ROUTES } from 'shared/app-shell-routes';
import { lendPath, PUBLISHED_LEND_PAGES } from 'shared/lend-pages';
import { EARN_VAULT_ACTIONS, ROUTE_META } from 'shared/seo';
import { LEGACY_STAKE_ROUTES } from 'scripts/legacy-stake-routes.mjs';

const routerSource = readFileSync(resolve(__dirname, '../router.tsx'), 'utf8');

const routerPaths = [...routerSource.matchAll(/\bpath: '([^']*)'/g)].map(
  ([, path]) => path,
);

const EARN_ACTIONS = [EARN_VAULT_DEPOSIT_SLUG, EARN_VAULT_WITHDRAW_SLUG];

// a router path → the concrete URLs it serves; null for the catch-all
const concreteUrls = (routerPath: string): string[] | null => {
  switch (routerPath) {
    case '*':
      return null;
    case 'earn/:vault':
      return EARN_VAULTS.map((vault) => `/earn/${vault}`);
    case 'earn/:vault/:action':
      return EARN_VAULTS.flatMap((vault) =>
        EARN_ACTIONS.map((action) => `/earn/${vault}/${action}`),
      );
    case 'lend/*':
      return PUBLISHED_LEND_PAGES.map(lendPath);
    case 'portfolio/*':
      return ['/portfolio', '/portfolio/activity', '/portfolio/token/abc'];
    default:
      if (/[:*]/.test(routerPath)) {
        throw new Error(`no expansion for router path "${routerPath}"`);
      }
      return [`/${routerPath}`];
  }
};

const appShellMatchers = APP_SHELL_ROUTES.map(
  ({ pattern }) =>
    new RegExp(`^${pattern.replace(/:[A-Za-z0-9_]+/g, '[^/]+')}$`),
);

const isServed = (url: string): boolean =>
  Object.hasOwn(ROUTE_META, url) ||
  Object.hasOwn(LEGACY_STAKE_ROUTES, url) ||
  appShellMatchers.some((matcher) => matcher.test(url));

describe('router routes served by nginx', () => {
  it('finds the route paths in app/router.tsx', () => {
    expect(routerPaths).toEqual(
      expect.arrayContaining([
        'swap',
        'earn',
        'earn/:vault',
        'earn/:vault/:action',
        'portfolio/*',
        'lend/*',
        'settings',
        '*',
      ]),
    );
  });

  it('serves exactly the published Lend pages without a wildcard shell', () => {
    const paths = Object.keys(ROUTE_META).filter(
      (path) => path === '/lend' || path.startsWith('/lend/'),
    );
    expect(paths).toEqual(concreteUrls('lend/*'));
    expect(isServed('/lend/markets/unknown')).toBe(false);
  });

  const urls = [
    ...STAKE_PATHS,
    ...Object.keys(LEGACY_STAKE_ROUTES),
    ...routerPaths.flatMap((path) => concreteUrls(path) ?? []),
  ];

  it.each(urls)(
    'serves %s from a prerendered page, shell or redirect',
    (url) => {
      expect(isServed(url)).toBe(true);
    },
  );
});

describe('EARN_VAULT_ACTIONS', () => {
  it('lists every earn vault', () => {
    expect(Object.keys(EARN_VAULT_ACTIONS).sort()).toEqual(
      [...EARN_VAULTS].sort(),
    );
  });

  it('has withdraw only for legacy vaults, deposit and withdraw for the rest', () => {
    for (const vault of EARN_VAULTS) {
      const actions = EARN_VAULT_ACTIONS[vault];
      const expected = (EARN_LEGACY_VAULTS as readonly string[]).includes(vault)
        ? [EARN_VAULT_WITHDRAW_SLUG]
        : [EARN_VAULT_DEPOSIT_SLUG, EARN_VAULT_WITHDRAW_SLUG];
      expect([...actions], vault).toEqual(expected);
    }
  });
});
