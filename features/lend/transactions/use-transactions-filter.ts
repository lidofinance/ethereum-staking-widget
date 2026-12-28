import { useCallback, useState } from 'react';

import { useDappStatus } from 'modules/web3';

/** the filter value that keeps only the connected account's rows */
export const ACCOUNT_FILTER = 'account';
export const LEND_TRANSACTIONS_SECTION_ID = 'lend-transactions';

/**
 * The filter of the transactions table, held by the page so the position
 * block can turn the table to the account's rows.
 */
export const useTransactionsFilter = () => {
  const { address } = useDappStatus();
  const [filter, setFilter] = useState<string[]>([]);

  // the account option leaves with the wallet
  if (!address && filter.includes(ACCOUNT_FILTER)) {
    setFilter(filter.filter((value) => value !== ACCOUNT_FILTER));
  }

  const showAccountTransactions = useCallback(() => {
    setFilter([ACCOUNT_FILTER]);
    document
      .getElementById(LEND_TRANSACTIONS_SECTION_ID)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return { filter, setFilter, showAccountTransactions };
};
