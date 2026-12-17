import { describe, expect, it } from 'vitest';

import { EARN_VAULT_ACTIONS, llmsTxt, ROUTE_META, sitemapXml } from '../seo';

describe('not-found page SEO', () => {
  it('has no route meta for a 404 page', () => {
    expect(Object.keys(ROUTE_META)).not.toContain('/404');
  });

  it('does not list a 404 page in the sitemap', () => {
    expect(sitemapXml()).not.toMatch(/404/);
  });
});

describe('llms.txt', () => {
  const text = llmsTxt();
  const linkLines = text.split('\n').filter((line) => line.startsWith('- ['));

  it('links every prerendered route once, with its description', () => {
    for (const path of Object.keys(ROUTE_META)) {
      const lines = linkLines.filter((line) =>
        line.includes(`](__PUBLIC_ORIGIN__${path}):`),
      );
      expect(lines, path).toHaveLength(1);
      expect(lines[0], path).toMatch(/\): \S/);
    }
  });

  it('lists the routes of vaults without deposits under Optional, the last section', () => {
    const optionalStart = text.indexOf('## Optional');
    const optional = text.slice(optionalStart);
    expect(text.lastIndexOf('## ')).toBe(optionalStart);

    for (const [vault, actions] of Object.entries(EARN_VAULT_ACTIONS)) {
      const hasDeposit = (actions as readonly string[]).includes('deposit');
      for (const action of actions) {
        const link = `](__PUBLIC_ORIGIN__/earn/${vault}/${action})`;
        expect(optional.includes(link), link).toBe(!hasDeposit);
      }
    }
  });

  it('opens with the title and a summary', () => {
    expect(text).toMatch(/^# Lido\n\n> \S/);
  });
});
