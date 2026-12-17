import { ErrorBoundaryFallback } from 'shared/components/error-boundary';

import { isPublishedLendPage } from './routing';
import { lendPath } from './routing/pages';

export { canViewLendCatalog, getEffectiveLendProduct } from './access';
export { LendPolicySchema } from './access/policy';
export { lendRouteMeta } from './seo';

// Keep Lend link-only until all builds ship the catalog, then use its path directly.
export const lendCatalogPath = isPublishedLendPage('catalog')
  ? lendPath('catalog')
  : null;

// An import failure happens before the layout's Outlet boundary can catch it.
export const loadLendPage = () =>
  import('./lend-page').catch(() => ({ default: ErrorBoundaryFallback }));
