import type { ManifestConfigPage } from 'config/external-config';

// Every staking page: the stake form is the app's index, the rest sit under
// /stake. Framework-free: keep router imports out
export const STAKE_PATH = {
  stake: '/',
  withdraw: '/stake/withdraw',
  wrap: '/stake/wrap',
  rewards: '/stake/rewards',
} as const;

export const STAKE_PATHS = Object.values(STAKE_PATH);

export type StakePath = (typeof STAKE_PATH)[keyof typeof STAKE_PATH];

type StakePageConfig = {
  /** the manifest page it stands for: that page's kill switch covers it */
  manifestPage: ManifestConfigPage;
  /** wide: the page column and its container are wider */
  layout: 'narrow' | 'wide';
  /** the document title, before "| Lido" */
  title: string;
};

export const STAKE_PAGES: Record<StakePath, StakePageConfig> = {
  [STAKE_PATH.stake]: {
    manifestPage: '/',
    layout: 'narrow',
    title: 'Stake',
  },
  [STAKE_PATH.withdraw]: {
    manifestPage: '/withdrawals',
    layout: 'narrow',
    title: 'Withdraw',
  },
  [STAKE_PATH.wrap]: {
    manifestPage: '/wrap',
    layout: 'narrow',
    title: 'Wrap',
  },
  // the history table needs the width
  [STAKE_PATH.rewards]: {
    manifestPage: '/rewards',
    layout: 'wide',
    title: 'Rewards history',
  },
};

export const isStakePath = (path: string): path is StakePath =>
  (STAKE_PATHS as readonly string[]).includes(path);

/** the root catch-all's segments: [] for the index */
export const toStakeSegments = (path: StakePath): string[] =>
  path.split('/').filter(Boolean);

/** null for anything that is not a known staking page */
export const parseStakeSegments = (
  segments: readonly string[] | undefined,
): StakePath | null => {
  const path = `/${(segments ?? []).join('/')}`;
  return isStakePath(path) ? path : null;
};
