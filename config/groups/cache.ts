import ms from 'ms';

export const CACHE_EXTERNAL_CONFIG_KEY = 'cache-external-config';
export const CACHE_EXTERNAL_CONFIG_TTL = ms('10m');
// short TTL for CONFIG_MANIFEST_PATH: cheap re-read, fast configmap propagation
export const CACHE_EXTERNAL_CONFIG_FILE_TTL = ms('1m');

export const CACHE_EXTERNAL_MANIFEST_HEADERS =
  'public, max-age=60, stale-if-error=1200, stale-while-revalidate=30';

export const CACHE_DEFAULT_HEADERS =
  'public, max-age=180, stale-if-error=1200, stale-while-revalidate=60';
export const CACHE_REWARDS_HEADERS =
  'public, max-age=30, stale-if-error=1200, stale-while-revalidate=30';
export const CACHE_PORTFOLIO_HEADERS =
  'public, max-age=60, stale-if-error=600, stale-while-revalidate=60';
// no stale-if-error/stale-while-revalidate: a stale `isValid: true` must not
// outlive max-age after an address is newly prohibited
export const CACHE_VALIDATION_HEADERS = 'public, max-age=30';
// /api/geo answers differ per visitor IP — a shared cache entry would hand one
// visitor's country to everyone behind the same edge node
export const CACHE_GEO_HEADERS = 'private, no-store, must-revalidate';

export const CACHE_DEFAULT_ERROR_HEADERS = 'no-store, must-revalidate';

// Prometheus scrapes /api/metrics directly every 15s; a cached body would just
// replay the previous sample, and there is nothing to revalidate against
export const CACHE_METRICS_HEADERS = 'no-store, must-revalidate';
