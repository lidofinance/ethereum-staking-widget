import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { parseHtml } from './parse-html';
import { walkIndexHtml } from './walk-index-html';

import type { Plugin } from 'vite';

const SERVER_RENDERER_MODULE = /\/react-dom\/.*server/;

/**
 * The prerender script renders the FAQ with `react-dom/server`, which lands
 * in a chunk of its own. The browser never runs it: drop the chunk and its
 * `modulepreload` links from the build output.
 */
export const dropServerRendererPreloadPlugin = (root: string): Plugin => {
  const distDir = resolve(root, 'dist');
  let serverRendererFiles: string[] = [];
  return {
    name: 'drop-server-renderer-preload',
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
            `drop-server-renderer-preload: ${importer.fileName} imports ${file} statically, the app would load the server renderer`,
          );
        }
      }
    },
    async closeBundle() {
      if (serverRendererFiles.length === 0) return;
      for (const htmlFile of await walkIndexHtml(distDir)) {
        const doc = parseHtml(await readFile(htmlFile, 'utf-8'));
        const links = doc
          .querySelectorAll('link[rel="modulepreload"]')
          .filter((link) =>
            serverRendererFiles.some((file) =>
              link.getAttribute('href')?.endsWith(file),
            ),
          );
        if (links.length === 0) continue;
        links.forEach((link) => link.remove());
        await writeFile(htmlFile, doc.toString());
      }
      for (const file of serverRendererFiles) {
        await rm(resolve(distDir, file), { force: true });
        await rm(resolve(distDir, `${file}.map`), { force: true });
      }
    },
  };
};
