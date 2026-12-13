import { describe, expect, it } from 'vitest';

import { ROUTE_META, sitemapXml } from '../seo';

describe('not-found page SEO', () => {
  it('has no route meta for a 404 page', () => {
    expect(Object.keys(ROUTE_META)).not.toContain('/404');
  });

  it('does not list a 404 page in the sitemap', () => {
    expect(sitemapXml()).not.toMatch(/404/);
  });
});
