import { describe, expect, it } from 'vitest';

import { getLegacyRedirectUrl } from 'features/staking/routing/legacy-routes/legacy-routes';
import { APP_SHELL_ROUTES } from 'shared/app-shell-routes';
import { ROUTE_META } from 'shared/seo';
import {
  LEGACY_STAKE_REDIRECTS,
  LEGACY_STAKE_ROUTES,
} from 'scripts/legacy-stake-routes.mjs';

import {
  LEGACY_REDIRECT_ARGS_VARIABLE,
  PAGE_CACHE_CONTROL,
  escapeNginxRegex,
  nginxRoutesConf,
  patternToLocationRegex,
  queryKeysRegex,
} from '../routes-conf';

import type { NginxRoutesConfInput } from '../routes-conf';

type Location = { modifier: '=' | '~'; key: string; body: string };

const parseLocations = (conf: string): Location[] =>
  [...conf.matchAll(/^location (=|~) (\S+) \{\n([\s\S]*?)\n\}$/gm)].map(
    ([, modifier, key, body]) => ({
      modifier: modifier as Location['modifier'],
      key,
      body,
    }),
  );

const findLocation = (conf: string, modifier: '=' | '~', key: string) =>
  parseLocations(conf).find(
    (location) => location.modifier === modifier && location.key === key,
  );

const requireLocation = (conf: string, key: string): Location => {
  const location = findLocation(conf, '=', key);
  if (!location) throw new Error(`no exact location ${key}`);
  return location;
};

const returnTarget = (location: Location): string => {
  const target = location.body.match(/return 307 (\S+);/)?.[1];
  if (!target) throw new Error(`no redirect in ${location.key}`);
  return target;
};

// what nginx puts into the Location header for the request query `args`
const expandNginxVariables = (target: string, args: string) =>
  target
    .replaceAll(LEGACY_REDIRECT_ARGS_VARIABLE, args ? `&${args}` : '')
    .replaceAll('$is_args', args ? '?' : '')
    .replaceAll('$args', args);

// the html page nginx serves when an own-query-key condition matches, else null
const ownKeyFallback = (location: Location, args: string): string | null => {
  const condition = location.body.match(
    /if \(\$args ~ "([^"]+)"\) \{\n\s+rewrite \^ (\S+) last;/,
  );
  if (!condition) return null;
  return new RegExp(condition[1]).test(args) ? condition[2] : null;
};

const pageHtml = (page: string) =>
  page === '/' ? '/index.html' : `${page}/index.html`;

const BASE = 'http://localhost';

const PRERENDERED_PAGES = ['/', '/shell', '/stake/wrap'];

const input = (overrides: Partial<NginxRoutesConfInput>) => ({
  legacyRedirects: [],
  appShellRoutes: [],
  prerenderedPages: PRERENDERED_PAGES,
  ...overrides,
});

const LEGACY_PATHS = Object.keys(LEGACY_STAKE_ROUTES);

describe('nginxRoutesConf legacy redirects', () => {
  const conf = nginxRoutesConf();

  it.each(LEGACY_PATHS)(
    'redirects %s and %s/ with 307 by exact location',
    (path) => {
      for (const key of [path, `${path}/`]) {
        const location = findLocation(conf, '=', key);
        expect(location, key).toBeDefined();
        expect(location?.body).toMatch(/return 307 \S+;/);
      }
    },
  );

  it('appends the request query to a target without own query', () => {
    const location = requireLocation(conf, '/wrap');
    expect(returnTarget(location)).toBe('/stake/wrap$is_args$args');
  });

  it('puts the own query before the request query', () => {
    expect(returnTarget(requireLocation(conf, '/wrap/unwrap'))).toBe(
      `/stake/wrap?tokenIn=wsteth${LEGACY_REDIRECT_ARGS_VARIABLE}`,
    );
    expect(returnTarget(requireLocation(conf, '/withdrawals/claim'))).toBe(
      `/stake/withdraw?claim=${LEGACY_REDIRECT_ARGS_VARIABLE}`,
    );
  });

  it('serves the target page for a request that repeats an own query key', () => {
    expect(requireLocation(conf, '/wrap/unwrap').body).toBe(
      [
        '  include /var/cache/nginx/security-headers.conf;',
        `  add_header cache-control "${PAGE_CACHE_CONTROL}" always;`,
        '  if ($args ~ "(^|&)tokenIn(=|&|$)") {',
        '    rewrite ^ /stake/wrap/index.html last;',
        '  }',
        `  return 307 /stake/wrap?tokenIn=wsteth${LEGACY_REDIRECT_ARGS_VARIABLE};`,
      ].join('\n'),
    );
    expect(requireLocation(conf, '/withdrawals/claim/').body).toBe(
      [
        '  include /var/cache/nginx/security-headers.conf;',
        `  add_header cache-control "${PAGE_CACHE_CONTROL}" always;`,
        '  if ($args ~ "(^|&)claim(=|&|$)") {',
        '    rewrite ^ /stake/withdraw/index.html last;',
        '  }',
        `  return 307 /stake/withdraw?claim=${LEGACY_REDIRECT_ARGS_VARIABLE};`,
      ].join('\n'),
    );
  });

  it('has no own-key condition for a route without own query', () => {
    expect(requireLocation(conf, '/wrap').body).not.toContain('if (');
  });

  describe('queryKeysRegex', () => {
    const regex = new RegExp(queryKeysRegex(['tokenIn']));

    it.each(['tokenIn=steth', 'a=1&tokenIn', 'tokenIn&a=1', 'a=1&tokenIn='])(
      'matches %s',
      (args) => {
        expect(regex.test(args)).toBe(true);
      },
    );

    it.each(['', 'tokenInx=1', 'xtokenIn=1', 'a=tokenIn', 'ref=abc'])(
      'does not match %s',
      (args) => {
        expect(regex.test(args)).toBe(false);
      },
    );

    it('covers several keys in one condition and escapes them', () => {
      expect(queryKeysRegex(['a.b', 'c'])).toBe('(^|&)(a\\.b|c)(=|&|$)');
    });
  });

  describe('server and client land on the same URL', () => {
    const queries = [
      '',
      'ref=abc&amount=1',
      'tokenIn=steth&ref=abc',
      'ref=abc&claim=1',
    ];

    it.each(LEGACY_PATHS.flatMap((path) => queries.map((q) => [path, q])))(
      '%s with query "%s"',
      (path, args) => {
        const location = requireLocation(conf, path);
        const fallbackPage = ownKeyFallback(location, args);
        const ownKeys = Object.keys(LEGACY_STAKE_ROUTES[path].query ?? {});
        const repeatsOwnKey = ownKeys.some((key) =>
          new URLSearchParams(args).has(key),
        );
        expect(fallbackPage !== null).toBe(repeatsOwnKey);
        if (fallbackPage !== null) {
          // no server redirect: the target page HTML, the client redirect resolves it
          expect(fallbackPage).toBe(pageHtml(LEGACY_STAKE_ROUTES[path].path));
          return;
        }
        const serverTarget = expandNginxVariables(returnTarget(location), args);
        const clientTarget = getLegacyRedirectUrl(
          path,
          new URLSearchParams(args),
        );
        if (clientTarget === null) throw new Error(`no client redirect`);

        const server = new URL(serverTarget, BASE);
        const client = new URL(clientTarget, BASE);
        expect(server.pathname).toBe(client.pathname);
        const keys = new Set([
          ...server.searchParams.keys(),
          ...client.searchParams.keys(),
        ]);
        for (const key of keys) {
          expect(server.searchParams.get(key), key).toBe(
            client.searchParams.get(key),
          );
        }
      },
    );
  });
});

describe('nginxRoutesConf app shell routes', () => {
  const conf = nginxRoutesConf();

  it('rewrites an exact page with and without trailing slash to the shell html', () => {
    const output = nginxRoutesConf(
      input({
        appShellRoutes: [{ pattern: '/portfolio/activity', shell: '/shell' }],
      }),
    );
    for (const key of ['/portfolio/activity', '/portfolio/activity/']) {
      const location = findLocation(output, '=', key);
      expect(location?.body).toContain('rewrite ^ /shell/index.html last;');
    }
  });

  it('rewrites to /index.html for the root shell', () => {
    const output = nginxRoutesConf(
      input({ appShellRoutes: [{ pattern: '/settings', shell: '/' }] }),
    );
    expect(findLocation(output, '=', '/settings')?.body).toContain(
      'rewrite ^ /index.html last;',
    );
    expect(findLocation(output, '=', '/settings/')?.body).toContain(
      'rewrite ^ /index.html last;',
    );
  });

  it('turns a :param pattern into one regex location', () => {
    const regex = patternToLocationRegex('/portfolio/token/:id');
    const location = findLocation(conf, '~', regex);
    expect(regex).toBe('^/portfolio/token/[^/]+/?$');
    expect(location?.body).toContain('rewrite ^ /portfolio/index.html last;');
    expect(findLocation(conf, '=', '/portfolio/token/:id')).toBeUndefined();
  });

  describe('the param regex', () => {
    const matcher = new RegExp(patternToLocationRegex('/portfolio/token/:id'));

    it.each(['/portfolio/token/abc', '/portfolio/token/abc/'])(
      'matches %s',
      (url) => {
        expect(matcher.test(url)).toBe(true);
      },
    );

    it.each([
      '/portfolio/token/',
      '/portfolio/token/a/b',
      '/portfolio/tokenx',
      '/portfolio/token',
    ])('does not match %s', (url) => {
      expect(matcher.test(url)).toBe(false);
    });
  });

  it('generates a location for every default app shell route', () => {
    const keys = parseLocations(conf).map(({ key }) => key);
    for (const { pattern } of APP_SHELL_ROUTES) {
      if (pattern.includes(':')) {
        expect(keys).toContain(patternToLocationRegex(pattern));
      } else {
        expect(keys).toContain(pattern);
        expect(keys).toContain(`${pattern}/`);
      }
    }
  });
});

describe('nginxRoutesConf static pages', () => {
  const locations = parseLocations(nginxRoutesConf());

  it('has no exact location for a prerendered page', () => {
    const exact = new Set(
      locations.filter((l) => l.modifier === '=').map((l) => l.key),
    );
    for (const page of Object.keys(ROUTE_META)) {
      expect(exact.has(page), page).toBe(false);
      expect(exact.has(`${page}/`), page).toBe(false);
    }
  });

  it('has no regex location matching a prerendered page', () => {
    const regexes = locations
      .filter((l) => l.modifier === '~')
      .map((l) => new RegExp(l.key));
    for (const page of Object.keys(ROUTE_META)) {
      for (const url of [page, `${page}/`]) {
        expect(
          regexes.some((regex) => regex.test(url)),
          url,
        ).toBe(false);
      }
    }
  });
});

describe('nginxRoutesConf validation', () => {
  it('rejects a legacy path with unsupported characters', () => {
    expect(() =>
      nginxRoutesConf(
        input({
          legacyRedirects: [{ source: '/a b;', destination: '/stake/wrap' }],
        }),
      ),
    ).toThrow(/legacy path .* unsupported characters/);
  });

  it('rejects a path with a trailing slash', () => {
    expect(() =>
      nginxRoutesConf(
        input({
          legacyRedirects: [{ source: '/old/', destination: '/stake/wrap' }],
        }),
      ),
    ).toThrow(/ends with a slash/);
  });

  it('rejects an app page with unsupported characters', () => {
    expect(() =>
      nginxRoutesConf(
        input({ appShellRoutes: [{ pattern: '/a{b}', shell: '/shell' }] }),
      ),
    ).toThrow(/app page .* unsupported characters/);
  });

  it('rejects a redirect target with an unsupported query', () => {
    for (const destination of [
      '/stake/wrap?a=b c',
      '/stake/wrap?a=b?c',
      '/stake/wrap?a=$x',
    ]) {
      expect(() =>
        nginxRoutesConf(
          input({ legacyRedirects: [{ source: '/old', destination }] }),
        ),
      ).toThrow(/unsupported query/);
    }
  });

  it('rejects a redirect target that is not a prerendered page', () => {
    expect(() =>
      nginxRoutesConf(
        input({
          legacyRedirects: [{ source: '/old', destination: '/missing' }],
        }),
      ),
    ).toThrow(/redirect target "\/missing" is not a prerendered page/);
  });

  it('rejects a shell that is not a prerendered page', () => {
    expect(() =>
      nginxRoutesConf(
        input({ appShellRoutes: [{ pattern: '/page', shell: '/missing' }] }),
      ),
    ).toThrow(/shell "\/missing" is not a prerendered page/);
  });

  it('rejects a malformed parameter segment', () => {
    expect(() =>
      nginxRoutesConf(
        input({ appShellRoutes: [{ pattern: '/a/x:id', shell: '/shell' }] }),
      ),
    ).toThrow(/malformed parameter "x:id"/);
  });

  it('rejects duplicate legacy locations', () => {
    expect(() =>
      nginxRoutesConf(
        input({
          legacyRedirects: [
            { source: '/old', destination: '/stake/wrap' },
            { source: '/old', destination: '/' },
          ],
        }),
      ),
    ).toThrow(/duplicate location "= \/old"/);
  });

  it('rejects a legacy path that is also an app page', () => {
    expect(() =>
      nginxRoutesConf(
        input({
          legacyRedirects: [{ source: '/old', destination: '/stake/wrap' }],
          appShellRoutes: [{ pattern: '/old', shell: '/shell' }],
        }),
      ),
    ).toThrow(/duplicate location/);
  });

  it('rejects two app pages with the same pattern', () => {
    expect(() =>
      nginxRoutesConf(
        input({
          appShellRoutes: [
            { pattern: '/a/:id', shell: '/shell' },
            { pattern: '/a/:id', shell: '/' },
          ],
        }),
      ),
    ).toThrow(/duplicate location/);
  });

  it('accepts the default input', () => {
    expect(LEGACY_STAKE_REDIRECTS.length).toBeGreaterThan(0);
    expect(() => nginxRoutesConf()).not.toThrow();
  });
});

describe('escapeNginxRegex', () => {
  it('escapes regex metacharacters', () => {
    expect(escapeNginxRegex('a.b*c+d?e|f(g)h[i]j{k}l^m$n\\o')).toBe(
      'a\\.b\\*c\\+d\\?e\\|f\\(g\\)h\\[i\\]j\\{k\\}l\\^m\\$n\\\\o',
    );
  });

  it('keeps plain path characters', () => {
    expect(escapeNginxRegex('/portfolio/token-1_a')).toBe(
      '/portfolio/token-1_a',
    );
  });
});
