import { LEND_PATH } from '../../../consts/urls';
import { LEND_MARKET_IDS } from './markets';
import { PUBLISHED_LEND_PAGES, type LendPageId } from './pages';

export { PUBLISHED_LEND_PAGES, type LendPageId };

export const lendPath = (page: LendPageId): string =>
  page === 'catalog' ? LEND_PATH : `${LEND_PATH}/markets/${page}`;

export const parseLendPath = (path: string): LendPageId | undefined => {
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, '');
  if (pathname === LEND_PATH) return 'catalog';
  return LEND_MARKET_IDS.find((id) => lendPath(id) === pathname);
};

export const isPublishedLendPage = (page: LendPageId): boolean =>
  (PUBLISHED_LEND_PAGES as readonly LendPageId[]).includes(page);
