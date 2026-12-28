import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

import { nginxRoutesConf } from '../nginx/routes-conf';

/** Write `dist-node/nginx-routes.conf` (outside the html root): legacy redirects and app-shell routes */
export const emitNginxRoutesPlugin = (root: string): Plugin => {
  const outDir = resolve(root, 'dist-node');
  let conf = '';
  return {
    name: 'emit-nginx-routes',
    apply: 'build',
    // a bad route table fails the build before bundling
    buildStart() {
      conf = nginxRoutesConf();
    },
    async writeBundle() {
      await mkdir(outDir, { recursive: true });
      await writeFile(resolve(outDir, 'nginx-routes.conf'), conf);
    },
  };
};
