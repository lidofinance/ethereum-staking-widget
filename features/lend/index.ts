import { ErrorBoundaryFallback } from 'shared/components/error-boundary';
import { lendPath } from 'shared/lend-pages';

import { isPublishedLendPage } from './routing';

export { canViewLendPage } from './access';
export { LendPolicySchema } from './access/policy';

// Keep Lend link-only until all builds ship the catalog, then use its path directly.
export const lendCatalogPath = isPublishedLendPage('catalog')
  ? lendPath('catalog')
  : null;

// An import failure happens before the layout's Outlet boundary can catch it.
export const loadLendPage = () =>
  import('./lend-page').catch(() => ({ default: ErrorBoundaryFallback }));
