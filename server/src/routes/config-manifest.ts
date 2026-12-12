import type { FastifyPluginAsync } from 'fastify';

import {
  fetchExternalManifest,
  getLastManifestSource,
} from '../utils/external-manifest.js';
import { applyCacheControl } from '../utils/cache-control.js';
import { allowAnyOrigin } from '../utils/cors.js';
import { ROUTES } from '../consts.js';

/**
 * Serves the config manifest from the same source the server itself reads:
 * the CONFIG_MANIFEST_PATH file or the cached remote manifest — port of
 * `pages/api/config-manifest.ts`. The web SPA fetches it at runtime, and
 * nginx embeds it into every HTML response via SSI (index.html), so the
 * first render uses the live manifest, not the bundled fallback.
 */

// CACHE_EXTERNAL_MANIFEST_HEADERS from config/groups/cache.ts
const CACHE_EXTERNAL_MANIFEST_HEADERS =
  'public, max-age=60, stale-if-error=1200, stale-while-revalidate=30';

export const configManifestRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get(ROUTES.api.configManifest, async (_req, reply) => {
    allowAnyOrigin(reply);
    const manifest = await fetchExternalManifest();
    // lets probes distinguish a degraded manifest from a healthy one
    reply.header('x-manifest-source', getLastManifestSource());
    applyCacheControl(reply, CACHE_EXTERNAL_MANIFEST_HEADERS);
    // `<` escaped: the body is spliced into a <script> element of the HTML
    return reply
      .type('application/json; charset=utf-8')
      .send(JSON.stringify(manifest).replace(/</g, '\\u003C'));
  });
};
