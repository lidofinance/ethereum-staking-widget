import { STAKE_PATH, type StakePath } from '../stake-path';
import { MODAL_PARAM } from '../use-modal-routing-state';

type LegacyRoute = {
  path: StakePath;
  /** what the new page needs to land where the old one did */
  query?: Readonly<Record<string, string>>;
};

// The pages before the staking rework, and the pre-release /stake index
const LEGACY_ROUTES: Readonly<Record<string, LegacyRoute>> = {
  '/stake': { path: STAKE_PATH.stake },
  '/wrap': { path: STAKE_PATH.wrap },
  '/wrap/unwrap': { path: STAKE_PATH.wrap, query: { tokenIn: 'wsteth' } },
  '/withdrawals': { path: STAKE_PATH.withdraw },
  '/withdrawals/request': { path: STAKE_PATH.withdraw },
  '/withdrawals/claim': {
    path: STAKE_PATH.withdraw,
    query: { [MODAL_PARAM.claim]: '' },
  },
  '/rewards': { path: STAKE_PATH.rewards },
};

/** every old path, as root catch-all segments */
export const LEGACY_SEGMENTS = Object.keys(LEGACY_ROUTES).map((path) =>
  path.split('/').filter(Boolean),
);

type LegacyQuery = Readonly<Record<string, string | string[] | undefined>>;

export type LegacyRedirect = {
  path: StakePath;
  query: Record<string, string | string[]>;
};

/**
 * Where an old URL goes now; null when it is no old page. Its query is kept
 * (referral, amount, embed params…): the new pages read the same names
 */
export const resolveLegacyRoute = (
  path: string,
  query: LegacyQuery = {},
): LegacyRedirect | null => {
  // the IPFS build serves paths with a trailing slash
  const normalized = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (!Object.hasOwn(LEGACY_ROUTES, normalized)) return null;
  const route = LEGACY_ROUTES[normalized];

  const kept: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) kept[key] = value;
  }
  return { path: route.path, query: { ...kept, ...route.query } };
};
