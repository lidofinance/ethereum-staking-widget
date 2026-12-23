import {
  createBrowserRouter,
  createHashRouter,
  replace,
  type RouteObject,
} from 'react-router';

import {
  LEGACY_PATHS,
  STAKE_PATH,
  StakeCardPage,
  StakingLayout,
  getLegacyRedirectUrl,
} from 'features/staking';
import { IPFSInfoBox } from 'features/ipfs';

import { PageLoadError, RouteErrorBoundary } from './route-error-boundary';
import RouterLayout from './router-layout';
import { hasTrailingSlash, stripTrailingSlashLoader } from './trailing-slash';

import type { ComponentType } from 'react';

// A lazy chunk per page; the stake card is the landing page, it stays in the
// entry chunk. A chunk that does not load becomes a page of its own: the
// router shows no error boundary for a route whose `lazy` never resolved.
const lazyRoute =
  (load: () => Promise<{ default: ComponentType }>) => async () => {
    try {
      return { Component: (await load()).default };
    } catch (error) {
      return { Component: () => <PageLoadError error={error} /> };
    }
  };

// IPFS gateways serve static files under a path prefix with no rewrite to
// index.html, so the route lives in the URL fragment there
const createRouter = __IPFS_MODE__ ? createHashRouter : createBrowserRouter;

const stakingNotice = __IPFS_MODE__ ? <IPFSInfoBox /> : undefined;

// `/` is the stake form, the other staking pages sit under /stake; the
// layout keeps their chain set mounted between them
const stakingRoute: RouteObject = {
  element: <StakingLayout notice={stakingNotice} />,
  children: [
    { index: true, Component: StakeCardPage },
    { path: STAKE_PATH.withdraw.slice(1), Component: StakeCardPage },
    {
      path: STAKE_PATH.wrap.slice(1),
      lazy: lazyRoute(() => import('./routes/stake-wrap')),
    },
    {
      path: STAKE_PATH.rewards.slice(1),
      lazy: lazyRoute(() => import('./routes/stake-rewards')),
    },
  ],
};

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
    // for an error outside a page, e.g. in the layout loader
    ErrorBoundary: RouteErrorBoundary,
    children: [
      stakingRoute,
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
      { path: 'lend/*', lazy: lazyRoute(() => import('./routes/lend')) },
      { path: 'settings', lazy: lazyRoute(() => import('./routes/settings')) },
      { path: '*', lazy: lazyRoute(() => import('./routes/not-found')) },
    ],
  },
]);
