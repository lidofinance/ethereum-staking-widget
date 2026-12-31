import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  LEGACY_REDIRECT_ARGS_VARIABLE,
  PAGE_CACHE_CONTROL,
} from 'scripts/nginx/routes-conf';

import { TRANSACTIONS_TIMEOUT_MS } from '../../../server/src/portfolio/transactions';
import { CONFIG_MANIFEST_FILE } from '../entrypoint.mjs';

const template = readFileSync(
  resolve(__dirname, '../default.conf.template'),
  'utf8',
);

type Location = { header: string; body: string };

const locations: Location[] = [
  ...template.matchAll(/^ {2}location ([^{]+)\{\n([\s\S]*?)^ {2}\}/gm),
].map(([, header, body]) => ({ header: header.trim(), body }));

describe('default.conf.template legacy redirects', () => {
  it('maps the legacy redirect args variable before the server block', () => {
    const variable = LEGACY_REDIRECT_ARGS_VARIABLE.replaceAll('$', '\\$');
    const map = template.match(
      new RegExp(`^map \\$args ${variable} \\{([\\s\\S]*?)^\\}`, 'm'),
    );
    if (!map) throw new Error('no map for the legacy redirect args variable');
    expect(map.index).toBeLessThan(template.indexOf('server {'));
    expect(map[1]).toMatch(/""\s+"";/);
    expect(map[1]).toMatch(/default\s+"&\$args";/);
  });

  it('keeps redirects relative', () => {
    expect(template).toContain('absolute_redirect off;');
  });

  it('includes the generated routes before the first regex location', () => {
    const include = template.indexOf('include /etc/nginx/routes.conf;');
    const firstRegexLocation = template.search(/^ {2}location ~/m);
    expect(include).toBeGreaterThan(-1);
    expect(firstRegexLocation).toBeGreaterThan(-1);
    expect(include).toBeLessThan(firstRegexLocation);
  });
});

describe('default.conf.template security headers', () => {
  // a location with its own add_header inherits none of the server's
  it('are included in every location that adds a header', () => {
    const withHeaders = locations.filter(({ body }) =>
      /^\s*add_header /m.test(body),
    );
    expect(withHeaders.length).toBeGreaterThan(0);
    for (const { header, body } of withHeaders) {
      expect(body, header).toMatch(
        /^\s*include \/var\/cache\/nginx\/security-headers\.conf;/m,
      );
    }
  });
});

describe('default.conf.template api proxy', () => {
  it('waits longer than the api waits for a portfolio history', () => {
    const api = locations.find(({ header }) => header === '/api/');
    const seconds = Number(api?.body.match(/proxy_read_timeout (\d+)s;/)?.[1]);
    expect(seconds * 1000).toBeGreaterThan(TRANSACTIONS_TIMEOUT_MS);
  });

  it('passes replies on without compressing them', () => {
    const api = locations.find(({ header }) => header === '/api/');
    expect(api?.body).toMatch(/^\s*gzip off;/m);
  });
});

describe('default.conf.template not-found handling', () => {
  it('serves the light 404 page with status 404 for unknown pages', () => {
    const root = locations.find(({ header }) => header === '/');
    if (!root) throw new Error('no location /');
    expect(root.body).toMatch(/try_files [^;]*=404;/);
    expect(root.body).toContain('error_page 404 /404.html;');
  });

  it('keeps a plain 404 for missing assets', () => {
    const assets = locations.filter(({ header }) => header.startsWith('~'));
    expect(assets.length).toBeGreaterThan(0);
    for (const { header, body } of assets) {
      expect(body, header).not.toContain('error_page');
    }
  });
});

describe('default.conf.template hashed asset cache-control', () => {
  it('is long for a found asset and off for a missing one', () => {
    const cacheMap = template.match(
      /map \$status \$hashed_asset_cache_control \{([^}]+)\}/,
    );
    expect(cacheMap?.[1]).toMatch(
      /~\^\[23\]\s+"public, max-age=31536000, immutable";/,
    );
    expect(cacheMap?.[1]).toMatch(/default\s+"no-store";/);
  });

  it('is set by the response status in the assets location', () => {
    const assets = locations.find(({ header }) => header.includes('js|css'));
    expect(assets?.body).toContain(
      'add_header cache-control $hashed_asset_cache_control always;',
    );
    expect(assets?.body).not.toContain('immutable');
  });
});

describe('default.conf.template compression', () => {
  it('serves pre-compressed files from the assets location only', () => {
    const precompressed = locations.filter(({ body }) =>
      body.includes('gzip_static on;'),
    );
    expect(precompressed).toHaveLength(1);
    expect(precompressed[0].header).toContain('js|css');
    expect(precompressed[0].body).toContain('gzip off;');
  });
});

describe('default.conf.template page cache-control', () => {
  it('matches the cache-control of the generated redirects', () => {
    const root = locations.find(({ header }) => header === '/');
    if (!root) throw new Error('no location /');
    const value = root.body.match(/add_header cache-control "([^"]+)" always;/);
    expect(value?.[1]).toBe(PAGE_CACHE_CONTROL);
  });
});

describe('default.conf.template config manifest include', () => {
  const manifest = locations.find(
    ({ header }) => header === '= /__ssi/config-manifest',
  );

  it('is reachable by subrequests only', () => {
    expect(manifest?.body).toMatch(/^\s*internal;/m);
  });

  it('serves the config manifest file through alias without proxying', () => {
    expect(manifest?.body).toContain(`alias ${CONFIG_MANIFEST_FILE};`);
    expect(manifest?.body).not.toContain('proxy_pass');
  });

  it('answers with the unavailable location when the file cannot be read', () => {
    expect(manifest?.body).toMatch(
      /error_page [\d ]+= @config_manifest_unavailable;/,
    );
    expect(
      locations.some(({ header }) => header === '@config_manifest_unavailable'),
    ).toBe(true);
  });

  it('proxies to the api from the /api/ location only', () => {
    const proxying = locations.filter(({ body }) =>
      body.includes('proxy_pass'),
    );
    expect(proxying.map(({ header }) => header)).toEqual(['/api/']);
  });
});
