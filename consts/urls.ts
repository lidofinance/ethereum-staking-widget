// TODO: path + basePath
// staking: the stake form is the index, the rest sit under /stake
export const HOME_PATH = '/';
// the root of every staking page but the index
export const STAKE_SECTION_PATH = '/stake';
export const WRAP_PATH = '/stake/wrap';
export const WITHDRAW_PATH = '/stake/withdraw';
export const REWARDS_PATH = '/stake/rewards';
export const SETTINGS_PATH = '/settings';

// Earn paths
export const EARN_PATH = '/earn';
export const SWAP_PATH = '/swap';
export const PORTFOLIO_PATH = '/portfolio';
export const LEND_PATH = '/lend';
export const SAVINGS_PATH = '/savings';

export const getPathWithoutFirstSlash = (path: string): string => {
  if (path.length === 0 || path[0] !== '/') return path;

  return path.slice(1, path.length);
};
