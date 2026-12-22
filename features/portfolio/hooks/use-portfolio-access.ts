import { useConfig } from 'config';
import { useIsLedgerLive } from 'modules/web3';

// the page asks for no data until it is known to be offered here
export const usePortfolioAccess = () => {
  const isLedgerLive = useIsLedgerLive();
  const { portfolio } = useConfig().externalConfig.products;

  return { isAllowed: !isLedgerLive && !portfolio.disabled };
};
