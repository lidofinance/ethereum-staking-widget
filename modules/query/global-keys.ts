import type { QueryKey } from '@tanstack/react-query';

/** the root of wagmi's `useBalance` keys */
export const WAGMI_BALANCE_KEY_ROOT = 'balance';

// The prefixes wagmi keys its account reads under (`useBalance`,
// `useReadContract`). A tx flow passes them in its `refetchScope` together
// with its feature scope, so a transaction whose outcome could not be read
// refreshes the account state without touching the manifest, geo, chart and
// history queries
export const ACCOUNT_READ_QUERY_KEYS: readonly QueryKey[] = [
  [WAGMI_BALANCE_KEY_ROOT],
  ['readContract'],
  ['readContracts'],
];
