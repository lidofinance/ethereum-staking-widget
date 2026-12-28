// The stake pages before the staking rework, and the pre-release /stake index.
// Plain ESM: nginx redirects them on the server (scripts/nginx/routes-conf.ts);
// the app redirects them too, the IPFS build has no server
// (features/staking/routing/legacy-routes).

/**
 * Old path → the staking page now, plus what that page needs to land where
 * the old one did
 * @type {Readonly<Record<string, { path: string; query?: Readonly<Record<string, string>> }>>}
 */
export const LEGACY_STAKE_ROUTES = {
  '/stake': { path: '/' },
  '/wrap': { path: '/stake/wrap' },
  '/wrap/unwrap': { path: '/stake/wrap', query: { tokenIn: 'wsteth' } },
  '/withdrawals': { path: '/stake/withdraw' },
  '/withdrawals/request': { path: '/stake/withdraw' },
  '/withdrawals/claim': { path: '/stake/withdraw', query: { claim: '' } },
  '/rewards': { path: '/stake/rewards' },
};

/** Server redirect targets; nginx appends the request's query */
export const LEGACY_STAKE_REDIRECTS = Object.entries(LEGACY_STAKE_ROUTES).map(
  ([source, { path, query }]) => ({
    source,
    destination: query ? `${path}?${new URLSearchParams(query)}` : path,
  }),
);
