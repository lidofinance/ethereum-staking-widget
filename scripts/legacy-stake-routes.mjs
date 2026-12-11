// The stake pages before the staking rework, and the pre-release /stake index.
// Plain ESM: next.config redirects them on the server, before anything renders;
// the IPFS build has no server and redirects them in the app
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

/** next.config redirects; the request's query is passed through */
export const LEGACY_STAKE_REDIRECTS = Object.entries(LEGACY_STAKE_ROUTES).map(
  ([source, { path, query }]) => ({
    source,
    destination: query ? `${path}?${new URLSearchParams(query)}` : path,
    permanent: false,
  }),
);
