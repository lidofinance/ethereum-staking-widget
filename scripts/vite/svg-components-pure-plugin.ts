import type { Plugin } from 'vite';

/**
 * Marks svgr's `*.svg?react` components side-effect free, so an icon barrel
 * (`assets/earn`) ships only the icons a chunk renders, not all of them.
 */
export const svgComponentsPurePlugin = (): Plugin => ({
  name: 'svg-components-pure',
  enforce: 'post',
  transform(code, id) {
    if (!id.endsWith('.svg?react')) return null;
    return { code, map: null, moduleSideEffects: false };
  },
});
