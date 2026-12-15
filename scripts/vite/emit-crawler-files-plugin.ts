import type { Plugin } from 'vite';

import { llmsTxt, sitemapXml } from '../../shared/seo';

/**
 * Emit `sitemap.xml` and `llms.txt` at build time from the prerendered
 * routes. URLs use the `__PUBLIC_ORIGIN__` placeholder — nginx `sub_filter`
 * rewrites them to the per-env absolute origin at response time.
 */
export const emitCrawlerFilesPlugin = (): Plugin => {
  return {
    name: 'emit-crawler-files',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: sitemapXml(),
      });
      this.emitFile({
        type: 'asset',
        fileName: 'llms.txt',
        source: llmsTxt(),
      });
    },
  };
};
