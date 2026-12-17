import { HOME_PATH, LEND_PATH, STAKE_SECTION_PATH } from 'consts/urls';
import { canViewLendPage } from 'features/lend/access';
import { isPublishedLendPage, parseLendPath } from 'features/lend/routing';

import { PRODUCT_PATHS, PRODUCTS } from './product-names';
import type { ManifestConfig } from './types';

// Route part of a router path or IPFS hash path: no query, no hash and no
// trailing slash, so `/earn/?tab=deposit` and `/earn` compare equal
const normalizePath = (path: string): string => {
  const route = path.split(/[?#]/u, 1)[0] ?? '';
  return route.replace(/\/+$/u, '') || '/';
};

const isUnder = (route: string, root: string) =>
  route === root || route.startsWith(`${root}/`);

export type RouteConfig = Pick<ManifestConfig, 'products'> & {
  fetchMeta?: { isPending: boolean };
};

/**
 * A route is off when the product that owns it is: stake owns `/` and
 * `/stake/*`, every other product its entry page and below. Query values are
 * ignored: `/swap?next=/earn` is the swap page
 */
export const isRouteDisabled = (path: string, config: RouteConfig): boolean => {
  const route = normalizePath(path);
  if (route === HOME_PATH || isUnder(route, STAKE_SECTION_PATH))
    return config.products.stake.disabled;
  if (isUnder(route, LEND_PATH)) {
    // Keep deep links during the first fetch. LendPage handles loading and 404s.
    const page = parseLendPath(route);
    if (!page || !isPublishedLendPage(page) || config.fetchMeta?.isPending)
      return false;
    return !canViewLendPage(
      config.products.lend,
      page === 'catalog' ? undefined : page,
    );
  }
  const owner = PRODUCTS.find((product) => {
    const root = PRODUCT_PATHS[product];
    return product !== 'stake' && root !== null && isUnder(route, root);
  });
  return !!owner && config.products[owner].disabled;
};
