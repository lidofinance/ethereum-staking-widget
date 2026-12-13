import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

import { parseHtml } from './parse-html';
import { walkPageHtml } from './walk-index-html';

/**
 * Live config manifest in the HTML. index.html ships a data element with an
 * nginx SSI include of the configmap manifest file
 * (infra/nginx/default.conf.template), so the first render uses the live
 * manifest; with an empty element the SPA uses the bundled copy and fetches
 * /api/config-manifest. This plugin:
 *  - dev serve / IPFS build: empties the element (no SSI there);
 *  - web build: checks every emitted page (each index.html and 404.html)
 *    still carries the SSI element.
 */

const TAG_OPEN = '<script type="application/json" id="config-manifest">';
const SSI_CONTENT =
  '<!--#config errmsg="" --><!--#include virtual="/__ssi/config-manifest" -->';

// Must match index.html byte-for-byte
export const CONFIG_MANIFEST_SSI_ELEMENT = `${TAG_OPEN}${SSI_CONTENT}</script>`;

export const configManifestEmbedPlugin = (
  root: string,
  isIpfs: boolean,
): Plugin => {
  let isBuild = false;
  return {
    name: 'config-manifest-embed',
    // post: closeBundle must see the per-route HTML written by the prerender
    enforce: 'post',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes(CONFIG_MANIFEST_SSI_ELEMENT)) {
          throw new Error(
            `config-manifest-embed: index.html lost the ${CONFIG_MANIFEST_SSI_ELEMENT} element`,
          );
        }
        if (isBuild && !isIpfs) return html;
        return html.replace(
          CONFIG_MANIFEST_SSI_ELEMENT,
          `${TAG_OPEN}</script>`,
        );
      },
    },
    async closeBundle() {
      if (!isBuild || isIpfs) return;
      const files = await walkPageHtml(resolve(root, 'dist'));
      for (const file of files) {
        const html = await readFile(file, 'utf-8');
        const elements = parseHtml(html)
          .querySelectorAll('script')
          .filter((el) => el.getAttribute('id') === 'config-manifest');
        if (
          elements.length !== 1 ||
          elements[0].innerHTML.trim() !== SSI_CONTENT
        ) {
          throw new Error(
            `config-manifest-embed: ${file} must carry exactly one SSI config-manifest element (got ${elements.length})`,
          );
        }
      }
    },
  };
};
