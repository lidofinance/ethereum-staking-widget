import { APP_SHELL_ROUTES } from '../../shared/app-shell-routes';
import { ROUTE_META } from '../../shared/seo';
import { LEGACY_STAKE_REDIRECTS } from '../legacy-stake-routes.mjs';

import type { AppShellRoute } from '../../shared/app-shell-routes';

export type LegacyRedirect = {
  source: string;
  destination: string;
};

export type NginxRoutesConfInput = {
  legacyRedirects: readonly LegacyRedirect[];
  appShellRoutes: readonly AppShellRoute[];
  prerenderedPages: readonly string[];
};

// defined by a map in infra/nginx/default.conf.template: `&<request query>` or empty
export const LEGACY_REDIRECT_ARGS_VARIABLE = '$legacy_redirect_args';

const SECURITY_HEADERS_INCLUDE = '/var/cache/nginx/security-headers.conf';

// same value as `location /` in infra/nginx/default.conf.template
export const PAGE_CACHE_CONTROL =
  'public, max-age=15, s-maxage=30, stale-if-error=604800, stale-while-revalidate=172800';

const PATH_CHARS = /^\/[A-Za-z0-9/_:-]*$/;
const QUERY_CHARS = /^[A-Za-z0-9_.*%+=&-]*$/;
const QUERY_KEY_CHARS = /^[A-Za-z0-9_.-]+$/;
const PARAM_SEGMENT = /^:[A-Za-z0-9_]+$/;

const DEFAULT_INPUT: NginxRoutesConfInput = {
  legacyRedirects: LEGACY_STAKE_REDIRECTS,
  appShellRoutes: APP_SHELL_ROUTES,
  prerenderedPages: Object.keys(ROUTE_META),
};

const assertPath = (path: string, label: string): void => {
  if (!PATH_CHARS.test(path)) {
    throw new Error(
      `nginx routes: ${label} "${path}" has unsupported characters`,
    );
  }
  if (path.length > 1 && path.endsWith('/')) {
    throw new Error(`nginx routes: ${label} "${path}" ends with a slash`);
  }
};

export const escapeNginxRegex = (value: string): string =>
  value.replace(/[\\^$.|?*+()[\]{}]/g, '\\$&');

// `/portfolio/token/:id` → `^/portfolio/token/[^/]+/?$`
export const patternToLocationRegex = (pattern: string): string => {
  const segments = pattern
    .split('/')
    .map((segment) =>
      PARAM_SEGMENT.test(segment) ? '[^/]+' : escapeNginxRegex(segment),
    );
  return `^${segments.join('/')}/?$`;
};

const exactLocations = (path: string): string[] =>
  path === '/' ? [path] : [path, `${path}/`];

const shellRewrite = (page: string): string =>
  `rewrite ^ ${page === '/' ? '' : page}/index.html last;`;

// request query has one of the keys: `(^|&)key(=|&|$)`
export const queryKeysRegex = (keys: readonly string[]): string => {
  const escaped = keys.map(escapeNginxRegex);
  const alternatives =
    escaped.length === 1 ? escaped[0] : `(${escaped.join('|')})`;
  return `(^|&)${alternatives}(=|&|$)`;
};

const ownQueryKeys = (query: string, destination: string): string[] => {
  const keys = query
    .split('&')
    .filter(Boolean)
    .map((pair) => pair.split('=')[0]);
  if (keys.some((key) => !QUERY_KEY_CHARS.test(key))) {
    throw new Error(
      `nginx routes: redirect target "${destination}" has an unsupported query key`,
    );
  }
  return [...new Set(keys)];
};

const legacyRedirectLocation = (
  location: string,
  path: string,
  query: string,
  ownKeys: readonly string[],
): string => {
  const target = query
    ? `${path}?${query}${LEGACY_REDIRECT_ARGS_VARIABLE}`
    : `${path}$is_args$args`;
  // a repeated own key reads as absent on the page: the client redirect resolves it
  const ownKeyFallback =
    ownKeys.length > 0
      ? [
          `  if ($args ~ "${queryKeysRegex(ownKeys)}") {`,
          `    ${shellRewrite(path)}`,
          '  }',
        ]
      : [];
  return [
    `location = ${location} {`,
    `  include ${SECURITY_HEADERS_INCLUDE};`,
    `  add_header cache-control "${PAGE_CACHE_CONTROL}" always;`,
    ...ownKeyFallback,
    `  return 307 ${target};`,
    '}',
  ].join('\n');
};

const legacyRedirectBlocks = (
  { source, destination }: LegacyRedirect,
  prerenderedPages: readonly string[],
): string[] => {
  assertPath(source, 'legacy path');
  const [path, query = '', ...rest] = destination.split('?');
  assertPath(path, 'redirect target');
  if (rest.length > 0 || !QUERY_CHARS.test(query)) {
    throw new Error(
      `nginx routes: redirect target "${destination}" has an unsupported query`,
    );
  }
  if (!prerenderedPages.includes(path)) {
    throw new Error(
      `nginx routes: redirect target "${path}" is not a prerendered page`,
    );
  }
  const ownKeys = ownQueryKeys(query, destination);
  return exactLocations(source).map((location) =>
    legacyRedirectLocation(location, path, query, ownKeys),
  );
};

const appShellBlocks = (
  { pattern, shell }: AppShellRoute,
  prerenderedPages: readonly string[],
): { keys: string[]; blocks: string[] } => {
  assertPath(pattern, 'app page');
  if (!prerenderedPages.includes(shell)) {
    throw new Error(`nginx routes: shell "${shell}" is not a prerendered page`);
  }
  const invalidSegment = pattern
    .split('/')
    .find((segment) => segment.includes(':') && !PARAM_SEGMENT.test(segment));
  if (invalidSegment !== undefined) {
    throw new Error(
      `nginx routes: app page "${pattern}" has a malformed parameter "${invalidSegment}"`,
    );
  }
  const rewrite = `  ${shellRewrite(shell)}`;
  const hasParams = pattern.includes(':');
  if (!hasParams) {
    const locations = exactLocations(pattern);
    return {
      keys: locations.map((location) => `= ${location}`),
      blocks: locations.map((location) =>
        [`location = ${location} {`, rewrite, '}'].join('\n'),
      ),
    };
  }
  const regex = patternToLocationRegex(pattern);
  return {
    keys: [`~ ${regex}`],
    blocks: [[`location ~ ${regex} {`, rewrite, '}'].join('\n')],
  };
};

const assertUniqueLocations = (keys: readonly string[]): void => {
  const seen = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) {
      throw new Error(`nginx routes: duplicate location "${key}"`);
    }
    seen.add(key);
  }
};

/** Text of the nginx file included in the `server {}` block of default.conf.template */
export const nginxRoutesConf = (
  input: NginxRoutesConfInput = DEFAULT_INPUT,
): string => {
  const { legacyRedirects, appShellRoutes, prerenderedPages } = input;

  const legacyKeys = legacyRedirects.flatMap(({ source }) =>
    exactLocations(source).map((location) => `= ${location}`),
  );
  const legacyBlocks = legacyRedirects.flatMap((redirect) =>
    legacyRedirectBlocks(redirect, prerenderedPages),
  );
  const appShell = appShellRoutes.map((route) =>
    appShellBlocks(route, prerenderedPages),
  );
  assertUniqueLocations([
    ...legacyKeys,
    ...appShell.flatMap(({ keys }) => keys),
  ]);

  return [
    '# Generated at build time by scripts/nginx/routes-conf.ts.',
    '',
    '# Legacy pages: 307 to the current page with the request query; a request',
    '# that repeats an own query key gets the target page HTML for the client redirect',
    ...legacyBlocks,
    '',
    '# App pages without own HTML: the shell page HTML with status 200 via location /',
    ...appShell.flatMap(({ blocks }) => blocks),
    '',
  ].join('\n');
};
