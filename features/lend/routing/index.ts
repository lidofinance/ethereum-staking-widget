import { LEND_PATH } from 'consts/urls';

import { LEND_MARKET_IDS, lendPath, type LendPageId } from './pages';

export const parseLendPath = (path: string): LendPageId | undefined => {
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, '');
  if (pathname === LEND_PATH) return 'catalog';
  return LEND_MARKET_IDS.find((id) => lendPath(id) === pathname);
};
