import {
  createBrowserRouter,
  createHashRouter,
  replace,
  type RouteObject,
} from 'react-router';

import {
  LEGACY_PATHS,
  STAKE_PATH,
  STAKE_PATHS,
  StakingRoute,
  getLegacyRedirectUrl,
} from 'features/staking';
import { IPFSInfoBox } from 'features/ipfs';
import { ErrorBoundaryFallback } from 'shared/components/error-boundary';

import RouterLayout from './router-layout';
import { hasTrailingSlash, stripTrailingSlashLoader } from './trailing-slash';

import type { ComponentType } from 'react';

// a lazy chunk per page: staking is the landing page, it stays in the entry chunk
const lazyRoute =
  (load: () => Promise<{ default: ComponentType }>) => async () => ({
    Component: (await load()).default,
  });

// IPFS gateways serve static files under a path prefix with no rewrite to
// index.html, so the route lives in the URL fragment there
const createRouter = __IPFS_MODE__ ? createHashRouter : createBrowserRouter;

const stakingNotice = __IPFS_MODE__ ? <IPFSInfoBox /> : undefined;

// `/` is the stake form, the other staking pages sit under /stake
const stakingRoutes: RouteObject[] = STAKE_PATHS.map((path) => {
  const element = <StakingRoute path={path} notice={stakingNotice} />;
  return path === STAKE_PATH.stake
    ? { index: true, element }
    : { path: path.slice(1), element };
});

// the pages before the staking rework go to their staking page, query kept
const legacyRoutes: RouteObject[] = LEGACY_PATHS.map((legacyPath) => ({
  path: legacyPath.slice(1),
  loader: ({ request }) => {
    const { searchParams, hash } = new URL(request.url);
    const target = getLegacyRedirectUrl(legacyPath, searchParams);
    // old in-page anchors are read by the new page; no history entry, so
    // Back leaves the app instead of landing on the old path again
    return target ? replace(target + hash) : null;
  },
}));

export const router = createRouter([
  {
    Component: RouterLayout,
    // `/wrap/` → `/wrap`; a layout loader does not re-run on child
    // navigations by itself, so URLs to normalize re-arm it
    loader: stripTrailingSlashLoader,
    shouldRevalidate: ({ nextUrl, defaultShouldRevalidate }) =>
      defaultShouldRevalidate || hasTrailingSlash(nextUrl.pathname),
    // the served body is empty until the app mounts (head-only prerender)
    HydrateFallback: () => null,
    children: [
      ...stakingRoutes,
      ...legacyRoutes,
      { path: 'swap', lazy: lazyRoute(() => import('./routes/swap')) },
      { path: 'earn', lazy: lazyRoute(() => import('./routes/earn')) },
      {
        path: 'earn/:vault',
        lazy: lazyRoute(() => import('./routes/earn-vault-redirect')),
      },
      {
        path: 'earn/:vault/:action',
        lazy: lazyRoute(() => import('./routes/earn-vault-action')),
      },
      {
        path: 'portfolio/*',
        lazy: lazyRoute(() => import('./routes/portfolio')),
      },
      {
        path: 'lend/*',
        // A failed route import happens before the layout's Outlet boundary mounts.
        lazy: lazyRoute(() =>
          import('./routes/lend').catch(() => ({
            default: ErrorBoundaryFallback,
          })),
        ),
      },
      { path: 'settings', lazy: lazyRoute(() => import('./routes/settings')) },
      { path: '*', lazy: lazyRoute(() => import('./routes/not-found')) },
    ],
  },
]);
