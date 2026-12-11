import type { FastifyPluginAsync } from 'fastify';

import { config } from '../config.js';
import metrics from '../metrics/index.js';
import {
  createClientLimiter,
  type ClientLimitScope,
} from '../portfolio/client-limit.js';
import { parseDisabledScopes } from '../portfolio/kill-switch.js';
import { createLambdaClient } from '../portfolio/lambda-client.js';
import { CLIENT_LIMITS, UPSTREAM_BUDGETS } from '../portfolio/limits.js';
import {
  createPortfolioPositionsHandler,
  createPortfolioRewardsHandler,
  createPortfolioService,
  createPortfolioTransactionsHandler,
  type PortfolioHandlerOptions,
} from '../portfolio/portfolio-handler.js';
import { createStethRewardsFetcher } from '../portfolio/steth-rewards.js';
import {
  createQuotaBreaker,
  createUpstreamGuard,
} from '../portfolio/upstream-guard.js';
import { CACHE_DEFAULT_ERROR_HEADERS } from '../utils/cache-control.js';
import { ROUTES } from '../consts.js';

// HTTP 429 is the request rate: a short pause for the whole key
const RATE_PAUSE_MS = 60 * 1000;
// HTTP 402 is a used-up quota: it stays used up, so the pause is long
const QUOTA_PAUSE_MS = 10 * 60 * 1000;

const PORTFOLIO_ROUTES = [
  ROUTES.api.portfolioPositions,
  ROUTES.api.portfolioRewards,
  ROUTES.api.portfolioTransactions,
];

// a control character would make fetch echo the key in its error
const isValidApiKey = (candidate: string | undefined): candidate is string =>
  !!candidate &&
  [...candidate].every((character) => {
    const charCode = character.charCodeAt(0);
    return charCode > 0x1f && charCode !== 0x7f;
  });

/**
 * `/api/portfolio/positions | rewards | transactions` over the P2P Lambda API.
 * One service per process: the routes share caches, budgets and pauses.
 * Without a valid P2P_LAMBDA_API_KEY every route answers 404.
 * No CORS: the handlers reject cross-site browser requests.
 */
export const portfolioRoute: FastifyPluginAsync = async (fastify) => {
  const apiKey = config.P2P_LAMBDA_API_KEY;
  if (apiKey && !isValidApiKey(apiKey)) {
    console.warn('[portfolio] P2P_LAMBDA_API_KEY is malformed, API disabled');
  }

  if (!isValidApiKey(apiKey)) {
    fastify.log.info(
      'portfolio: no valid P2P_LAMBDA_API_KEY — routes return 404',
    );
    for (const route of PORTFOLIO_ROUTES) {
      fastify.get(route, async (_req, reply) => {
        reply.header('cache-control', CACHE_DEFAULT_ERROR_HEADERS);
        return reply.code(404).send();
      });
    }
    return;
  }

  const disabledScopes = parseDisabledScopes(config.P2P_LAMBDA_DISABLED);
  if (!disabledScopes.isValid) {
    console.warn('[portfolio] P2P_LAMBDA_DISABLED is malformed, API disabled');
  }

  // the request rate and the quota are both shared by every kind of call
  const rateBreaker = createQuotaBreaker();
  const quotaBreaker = createQuotaBreaker();

  const createClient = (scope: ClientLimitScope) =>
    createLambdaClient({
      apiKey,
      guard: createUpstreamGuard({
        ...UPSTREAM_BUDGETS[scope],
        breakerMs: RATE_PAUSE_MS,
        breaker: rateBreaker,
        quotaBreakerMs: QUOTA_PAUSE_MS,
        quotaBreaker,
        disabled: disabledScopes.scopes.has(scope),
        onReject: (reason) =>
          metrics.request.portfolioUpstreamRejected.labels(scope, reason).inc(),
        onResult: (callResult) =>
          metrics.request.portfolioUpstreamCalls
            .labels(scope, callResult)
            .inc(),
      }),
    });

  const service = createPortfolioService(
    createClient('positions'),
    createClient('history'),
    createClient('rewards'),
    {
      fetchStethRewards: config.REWARDS_BACKEND
        ? createStethRewardsFetcher({ backendUrl: config.REWARDS_BACKEND })
        : undefined,
    },
  );

  const handlerOptions: PortfolioHandlerOptions = {
    limiter: createClientLimiter({
      limits: CLIENT_LIMITS,
      onLimit: (limit) =>
        metrics.request.portfolioClientLimited.labels(limit).inc(),
    }),
    onRequest: (scope, clientIpPresence) =>
      metrics.request.portfolioRequests.labels(scope, clientIpPresence).inc(),
    onStale: (scope) =>
      metrics.request.portfolioStaleServed.labels(scope).inc(),
  };

  fastify.get(
    ROUTES.api.portfolioPositions,
    createPortfolioPositionsHandler(service, handlerOptions),
  );
  fastify.get(
    ROUTES.api.portfolioRewards,
    createPortfolioRewardsHandler(service, handlerOptions),
  );
  fastify.get(
    ROUTES.api.portfolioTransactions,
    createPortfolioTransactionsHandler(service, handlerOptions),
  );
};
