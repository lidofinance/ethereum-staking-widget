import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { ROUTE_META } from '../../shared/seo';
import { faqPageJsonLd } from './faq-json-ld';
import { parseHtml } from './parse-html';
import {
  appendJsonLd,
  moveModuleLoadingAfterContent,
  notFoundPageHtml,
  removeModulePreloads,
} from './prerendered-html';
import { NOT_FOUND_PAGE_FILE, walkIndexHtml } from './walk-index-html';

import type { Plugin } from 'vite';

const SERVER_RENDERER_MODULE = /\/react-dom\/.*server/;

/**
 * Finishes every prerendered `dist/<route>/index.html`, in one pass:
 *  - JSON-LD: the route's `jsonLd` from `ROUTE_META` and the `FAQPage` of
 *    the FAQ prerendered into `#root`;
 *  - the chunk with `react-dom/server` (used by the prerender only) leaves
 *    the build output and the `modulepreload` links;
 *  - module loading moves below the page's text;
 *  - `404.html`, the page nginx serves for unknown URLs, from the final home page.
 * Runs in `writeBundle`, so plugins reading the HTML in `closeBundle` see
 * the final files.
 */
export const prerenderedHtmlPlugin = (root: string): Plugin => {
  const distDir = resolve(root, 'dist');
  let serverRendererFiles: string[] = [];
  return {
    name: 'prerendered-html',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter(
        (output) => output.type === 'chunk',
      );
      serverRendererFiles = chunks
        .filter((chunk) =>
          Object.keys(chunk.modules).some((id) =>
            SERVER_RENDERER_MODULE.test(id),
          ),
        )
        .map((chunk) => chunk.fileName);
      for (const file of serverRendererFiles) {
        const importer = chunks.find((chunk) => chunk.imports.includes(file));
        if (importer) {
          throw new Error(
            `prerendered-html: ${importer.fileName} imports ${file} statically, the app would load the server renderer`,
          );
        }
      }
    },
    async writeBundle() {
      for (const file of await walkIndexHtml(distDir)) {
        const routePath =
          file.slice(distDir.length).replace(/\/index\.html$/, '') || '/';
        const doc = parseHtml(await readFile(file, 'utf-8'));
        removeModulePreloads(doc, serverRendererFiles);
        moveModuleLoadingAfterContent(doc);
        appendJsonLd(
          doc,
          [ROUTE_META[routePath]?.jsonLd, faqPageJsonLd(doc)].filter(
            (block) => block !== undefined,
          ),
        );
        await writeFile(file, doc.toString());
      }
      await writeFile(
        resolve(distDir, NOT_FOUND_PAGE_FILE),
        notFoundPageHtml(
          await readFile(resolve(distDir, 'index.html'), 'utf-8'),
        ),
      );
      for (const file of serverRendererFiles) {
        await rm(resolve(distDir, file), { force: true });
        await rm(resolve(distDir, `${file}.map`), { force: true });
      }
    },
  };
};
