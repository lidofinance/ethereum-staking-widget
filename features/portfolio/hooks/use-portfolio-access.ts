import { useSearchParams } from 'react-router';

import { useConfig } from 'config';
import { useIsLedgerLive } from 'modules/web3';
import { getSingleQueryParam } from 'utils/get-single-query-param';

const LEDGER_LIVE_APP = 'ledger-live';

// the page asks for no data until it is known to be offered here
export const usePortfolioAccess = () => {
  const [searchParams] = useSearchParams();
  const isLedgerLive = useIsLedgerLive();
  const { portfolio } = useConfig().externalConfig.products;

  // the URL flag is read directly: the shared app flag lands a render later
  const isBlocked =
    isLedgerLive ||
    getSingleQueryParam(searchParams, 'app') === LEDGER_LIVE_APP ||
    portfolio.disabled;

  return { isAllowed: !isBlocked };
};
