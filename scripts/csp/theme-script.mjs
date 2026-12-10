// The theme bootstrap script of pages/_document and its CSP hash. Plain ESM:
// server.mjs builds the header from it without the TS sources.
import { createHash } from 'crypto';
import { themeCookieKey } from '@lidofinance/lido-app-ui';

/**
 * Sets data-lido-theme before the first paint: ?theme=, then the theme
 * cookie, then the system theme. lido-shared-ui drops the attribute to follow
 * the system, but lido-app-ui tokens switch on it only, so it is put back.
 */
export const THEME_SCRIPT = `(function () {
  var root = document.documentElement;
  var pick = function () {
    var query = (new URLSearchParams(location.search).get('theme') || '').toLowerCase();
    if (query === 'light' || query === 'dark') return query;
    var cookie = document.cookie.match(/(?:^|; )${themeCookieKey}=(light|dark)(?:;|$)/);
    if (cookie) return cookie[1];
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  root.dataset.lidoTheme = pick();
  new MutationObserver(function () {
    if (!root.dataset.lidoTheme) root.dataset.lidoTheme = pick();
  }).observe(root, { attributes: true, attributeFilter: ['data-lido-theme'] });
})();`;

export const THEME_SCRIPT_HASH = `'sha256-${createHash('sha256')
  .update(THEME_SCRIPT)
  .digest('base64')}'`;
