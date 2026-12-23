import { LEND_PATH } from 'consts/urls';
import { getActiveLendDeployment } from 'modules/lend';

import { LEND_MARKET_IDS, lendPath, type LendPageId } from './pages';

export const parseLendPath = (path: string): LendPageId | undefined => {
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, '');
  if (pathname === LEND_PATH) return 'catalog';
  return LEND_MARKET_IDS.find((id) => lendPath(id) === pathname);
};

/** the markets of the active deployment that have a page */
export const getAvailableLendMarketIds = () => {
  const deployment = getActiveLendDeployment();
  return LEND_MARKET_IDS.filter((id) =>
    deployment?.markets.some((market) => market.id === id),
  );
};

/** the page of a path; none for a market the active deployment lacks */
export const getLendPage = (path: string): LendPageId | undefined => {
  const page = parseLendPath(path);
  if (!page || page === 'catalog') return page;
  return getAvailableLendMarketIds().includes(page) ? page : undefined;
};
