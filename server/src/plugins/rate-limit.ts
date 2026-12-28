import fp from 'fastify-plugin';
import rateLimit from '@fastify/rate-limit';
import type {
  FastifyInstance,
  FastifyPluginAsync,
  FastifyRequest,
} from 'fastify';

import {
  getClientKey,
  getNetworkKey,
  NETWORK_LIMIT_FACTOR,
} from '../utils/client-key.js';
import { getClientIp } from '../utils/client-request-headers.js';

export interface RateLimitOptions {
  max: number;
  timeWindow: number;
}

/**
 * Global rate limit per client, using @fastify/rate-limit.
 *
 * The client is the address Cloudflare reports, an IPv6 client is its /64. The
 * origin must accept traffic from Cloudflare only. Without that header (local
 * run, probes) the client is the socket peer, never X-Forwarded-For.
 */
const getRateLimitIp = (req: FastifyRequest): string =>
  getClientIp(req) ?? req.socket.remoteAddress ?? '';

class NetworkLimitError extends Error {
  readonly statusCode = 429;

  constructor() {
    super('Rate limit exceeded');
  }
}

export const rateLimitPlugin: FastifyPluginAsync<RateLimitOptions> = fp(
  async (fastify: FastifyInstance, opts: RateLimitOptions) => {
    await fastify.register(rateLimit, {
      global: true,
      max: opts.max,
      timeWindow: opts.timeWindow,
      keyGenerator: (req) => getClientKey(getRateLimitIp(req)),
      addHeadersOnExceeding: {
        'x-ratelimit-limit': true,
        'x-ratelimit-remaining': true,
        'x-ratelimit-reset': true,
      },
      addHeaders: {
        'x-ratelimit-limit': true,
        'x-ratelimit-remaining': true,
        'x-ratelimit-reset': true,
        'retry-after': true,
      },
    });

    const checkNetworkLimit = fastify.createRateLimit({
      max: opts.max * NETWORK_LIMIT_FACTOR,
      keyGenerator: (req) => getNetworkKey(getRateLimitIp(req)) ?? '',
    });

    // Runs after the client limit (onRequest), so a request refused there does
    // not count for the other clients of the /48.
    fastify.addHook('preParsing', async (req, reply) => {
      if (!getNetworkKey(getRateLimitIp(req))) return;
      const usage = await checkNetworkLimit(req);
      if (usage.isAllowed || !usage.isExceeded) return;
      reply.header('retry-after', usage.ttlInSeconds);
      throw new NetworkLimitError();
    });
  },
);
