import type { Plugin } from 'vite';

import { THEME_SCRIPT } from '../csp/theme-script.mjs';

/** puts the theme bootstrap first in <head>, so the first paint has the theme */
export const themeScriptPlugin = (): Plugin => ({
  name: 'theme-script',
  transformIndexHtml: () => [
    { tag: 'script', children: THEME_SCRIPT, injectTo: 'head-prepend' },
  ],
});
