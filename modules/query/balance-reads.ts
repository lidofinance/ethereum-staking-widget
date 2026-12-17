import { WAGMI_BALANCE_KEY_ROOT } from './global-keys';

import type { Query, QueryClient } from '@tanstack/react-query';

/**
 * `meta` of a read that holds account balances under its own key: every tx
 * refreshes it together with wagmi's balances
 */
export const BALANCE_READ_META = { isBalanceRead: true };

const isBalanceRead = ({ queryKey, meta }: Query) =>
  queryKey[0] === WAGMI_BALANCE_KEY_ROOT || meta?.isBalanceRead === true;

/** marks stale wagmi's balances and every read with `BALANCE_READ_META` */
export const invalidateBalanceReads = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ predicate: isBalanceRead });
