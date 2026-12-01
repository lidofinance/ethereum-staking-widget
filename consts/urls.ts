// TODO: path + basePath
export const HOME_PATH = '/';
export const WRAP_PATH = '/wrap';
export const WRAP_UNWRAP_PATH = '/wrap/unwrap';
export const WITHDRAWALS_PATH = '/withdrawals';
export const WITHDRAWALS_REQUEST_PATH = '/withdrawals/request';
export const WITHDRAWALS_CLAIM_PATH = '/withdrawals/claim';
export const REWARDS_PATH = '/rewards';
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
