import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { THEME_SCRIPT_HASH } from '@lidofinance/lido-app-ui';

import { metaTagsToHtml, pageMeta } from '../../shared/seo';
import { parseHtml, requireHead } from './parse-html';
import { WINDOW_ENV_LOADER_CSP_HASH } from './window-env-plugin';
import { resolveCowswapBaseUrl } from '../csp/content-security-policy.mjs';

/**
 * IPFS serves a single `index.html` (no path-based routing), so the
 * per-route prerender plugin is off there. Inject the default
 * og/twitter/description block statically (no canonical — the gateway URL
 * isn't canonical), the CSP `<meta http-equiv>` (was `_document.tsx` +
 * next-secure-headers; directives that only work as HTTP headers —
 * frame-ancestors, report-uri — are omitted per spec), and relativize
 * absolute asset hrefs so the build works from any gateway path prefix.
 */
export const ipfsHeadDefaultsPlugin = (): Plugin => {
  // IPFS SPA base-path reference:
  // https://github.com/Velenir/nextjs-ipfs-example
  //
  // IPFS gateways serve the build from arbitrary path prefixes
  // (/ipfs/<CID>/...), so relative asset URLs need a <base> pointing at the
  // current directory. The script must run before the bundle evaluates.
  const IPFS_BASE_SCRIPT_CONTENT = `
(function () {
  const base = document.createElement('base');
  base.href = window.location.pathname;
  document.head.append(base);
})();
`;

  const IPFS_BASE_SCRIPT_HASH =
    'sha256-' +
    createHash('sha256').update(IPFS_BASE_SCRIPT_CONTENT).digest('base64');

  // Same resolver as COWSWAP_BASE_URL in modules/dexes/cowswap/consts.ts
  const cowswapWidgetBaseUrl = resolveCowswapBaseUrl(
    process.env.COWSWAP_WIDGET_BASE_URL,
  );
  if (!/^https:\/\/[\w.-]+(:\d+)?(\/[\w.~/-]*)?$/.test(cowswapWidgetBaseUrl)) {
    throw new Error('COWSWAP_WIDGET_BASE_URL must be a plain https URL');
  }

  // Mirrors the non-report parts of the legacy config/csp for IPFS mode.
  const csp = [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data: https://fonts.reown.com",
    "img-src 'self' data: blob: https://*.walletconnect.org https://*.walletconnect.com",
    // The only inline scripts in the IPFS build are the <base> bootstrap
    // above, the window.__env__ loader and the theme bootstrap
    `script-src 'self' '${IPFS_BASE_SCRIPT_HASH}' '${WINDOW_ENV_LOADER_CSP_HASH}' ${THEME_SCRIPT_HASH}`,
    "connect-src 'self' https: wss:",
    `frame-src 'self' ${cowswapWidgetBaseUrl} https://*.walletconnect.org https://*.walletconnect.com`,
    "child-src 'self' https://*.walletconnect.org https://*.walletconnect.com",
    "worker-src 'none'",
    "object-src 'none'",
    "media-src 'self'",
    "manifest-src 'self'",
    "form-action 'self'",
    "script-src-attr 'none'",
  ].join('; ');

  return {
    name: 'ipfs-head-defaults',
    transformIndexHtml(html) {
      const doc = parseHtml(html);
      // Relativize absolute asset URLs (hand-written favicon/manifest hrefs
      // in index.html — vite's `base: './'` covers everything it emits
      // itself).
      for (const el of doc.querySelectorAll('*')) {
        for (const attr of ['href', 'src'] as const) {
          const value = el.getAttribute(attr);
          if (value?.startsWith('/') && !value.startsWith('//')) {
            el.setAttribute(attr, `.${value}`);
          }
        }
      }
      const head = requireHead(doc, 'ipfs-head-defaults');
      const charset = head.querySelector('meta[charset]');
      if (!charset) {
        throw new Error('ipfs-head-defaults: no charset in the <head>');
      }
      // the policy covers only what comes after it, so it goes first
      charset.remove();
      head.insertAdjacentHTML(
        'afterbegin',
        `${charset.toString()}
<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
      );
      head.insertAdjacentHTML(
        'beforeend',
        `<script>${IPFS_BASE_SCRIPT_CONTENT}</script>
${metaTagsToHtml(pageMeta(undefined))}\n  `,
      );
      return doc.toString();
    },
  };
};
