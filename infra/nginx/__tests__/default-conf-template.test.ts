import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  LEGACY_REDIRECT_ARGS_VARIABLE,
  PAGE_CACHE_CONTROL,
} from 'scripts/nginx/routes-conf';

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
    const variable = LEGACY_REDIRECT_ARGS_VARIABLE.replace('$', '\\$');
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

describe('default.conf.template not-found handling', () => {
  it('serves the app shell with status 404 for unknown pages', () => {
    const root = locations.find(({ header }) => header === '/');
    if (!root) throw new Error('no location /');
    expect(root.body).toMatch(/try_files [^;]*=404;/);
    expect(root.body).toContain('error_page 404 /index.html;');
  });

  it('keeps a plain 404 for missing assets', () => {
    const assets = locations.filter(({ header }) => header.startsWith('~'));
    expect(assets.length).toBeGreaterThan(0);
    for (const { header, body } of assets) {
      expect(body, header).not.toContain('error_page');
    }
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
