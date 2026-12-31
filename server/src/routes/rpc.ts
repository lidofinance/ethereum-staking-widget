import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  rpcFactory,
  type FetchRPC,
  type RpcProviders,
} from '@lidofinance/api-rpc-proxy';
import { fetchRpc } from '@lidofinance/rpc';

import { PROVIDER_MAX_BATCH, config, rpcProvidersUrls } from '../config.js';
import {
  allowedCallAddresses,
  allowedLogsAddresses,
} from '../data/rpc-allowlist.js';
import metrics from '../metrics/index.js';
import { collectRequestAddressMetric } from '../metrics/collect-request-address-metric.js';
import { SECURITY_HEADERS } from '../plugins/security-headers.js';
import { JSON_CONTENT_TYPE } from '../utils/enforce-json-only.js';
import { createGasEstimateGuard } from '../utils/gas-estimate-guard.js';
import { limitCallGas } from '../utils/limit-call-gas.js';
import { ROUTES } from '../consts.js';
import { USER_AGENT } from 'config/groups/app';

/**
 * JSON-RPC proxy — THE security-critical surface. The requests are checked
 * and relayed by `rpcFactory` of `@lidofinance/api-rpc-proxy`:
 *
 *   - method allowlist (ALLOWED_METHODS)
 *   - `eth_call` only to the per-chain contract allowlist, with no state
 *     or block overrides and no call without `to`
 *   - gas estimates only for the same contracts, see createGasEstimateGuard
 *   - the gas of a call and of an estimate is limited, see limitCallGas
 *   - `eth_getLogs` only for an allowlisted, non-empty `address`, over at
 *     most MAX_LOGS_RANGE blocks or one block by its hash
 *   - batch size ≤ PROVIDER_MAX_BATCH, response size ≤ MAX_RESPONSE_BYTES
 *   - failover between the upstream URLs of the chain, which come from
 *     server-only env and never leave the process unmasked
 *
 * This file adds what is specific to this app: `?chainId=` is mandatory,
 * the checks of gas, the app metrics, the security headers, JSON
 * refusals. A refused request is answered 400, an oversized upstream reply
 * 413, upstreams that all answer with an error 502, upstreams that cannot be
 * reached 500.
 *
 * NO CORS here on purpose — the RPC proxy is same-origin only.
 * JSON-only request/response guard: utils/enforce-json-only.ts (registered in index.ts).
 */
const MAX_LOGS_RANGE = 20_000;
const MAX_RESPONSE_BYTES = 1_000_000;
// how long one upstream request may take in all, its body included
const UPSTREAM_REQUEST_TIMEOUT_MS = 15_000;

const ALLOWED_METHODS = [
  'test',
  'eth_call',
  'eth_gasPrice',
  'eth_getCode',
  'eth_estimateGas',
  'eth_getBlockByNumber',
  'eth_feeHistory',
  'eth_maxPriorityFeePerGas',
  'linea_estimateGas',
  'eth_getBalance',
  'eth_blockNumber',
  'eth_getTransactionByHash',
  'eth_getTransactionReceipt',
  'eth_getTransactionCount',
  'eth_sendRawTransaction',
  'eth_getLogs',
  'eth_chainId',
  'net_version',
];

const isRefusedEstimate = createGasEstimateGuard(allowedCallAddresses);

const querySchema = z.object({
  chainId: z.coerce.number().int().positive(),
});

const safeHostname = (url: string): string => {
  try {
    return new URL(url).hostname;
  } catch {
    return 'invalid-url';
  }
};

const statusBucket = (status: number): string => {
  return `${Math.min(Math.max(Math.floor(status / 100), 1), 5)}xx`;
};

// Asks an upstream: the time to its response headers goes to the metrics,
// and the whole request, body included, has a deadline. The reply is passed
// on as JSON whatever type the upstream names: the proxy copies that header
// to the client.
const fetchUpstream: FetchRPC = async (url, init) => {
  // the proxy stops waiting for the headers; this also ends a body that stalls
  const deadline = AbortSignal.timeout(UPSTREAM_REQUEST_TIMEOUT_MS);
  const endUpstream = metrics.request.apiTimingsExternal.startTimer({
    hostname: safeHostname(url),
    entity: 'rpc',
  });
  try {
    const response = await fetchRpc(url, {
      ...init,
      signal: init.signal ? AbortSignal.any([init.signal, deadline]) : deadline,
      headers: { 'user-agent': USER_AGENT },
    });
    endUpstream({ status: statusBucket(response.status) });
    const contentLength = response.headers.get('content-length');
    return new Response(response.body, {
      status: response.status,
      headers: {
        'content-type': JSON_CONTENT_TYPE,
        ...(contentLength && { 'content-length': contentLength }),
      },
    });
  } catch (error) {
    endUpstream({ status: '5xx' });
    throw error;
  }
};

// the chains that have an upstream to ask
const providers = Object.fromEntries(
  Object.entries(rpcProvidersUrls).filter(([, urls]) => urls.length > 0),
) as RpcProviders;

const hasNamedParams = (call: unknown) =>
  typeof call === 'object' &&
  call !== null &&
  'params' in call &&
  call.params != null &&
  !Array.isArray(call.params);

// true for a reply body that is not JSON: the text of a refusal by the proxy
const isPlainText = (payload: unknown): payload is string => {
  if (typeof payload !== 'string') return false;
  try {
    JSON.parse(payload);
    return false;
  } catch {
    return true;
  }
};

// Cap the request body below the server's 1 MiB default, sized off the largest
// batches this app actually sends. Withdrawal reads pass request-id arrays, and
// the transport packs up to PROVIDER_MAX_BATCH calls per POST:
//   getClaimableEther, MAX_SHOWN_REQUEST_PER_TYPE (1024) x 2 arrays  128kb
//   findCheckpointHints, 1024 ids                                     64kb
//   getWithdrawalStatus, STATUS_BATCH_SIZE (500) ids                  32kb
//   claimWithdrawals, MAX_REQUESTS_COUNT (256)                        32kb
// Two large reads in one batch window reach ~193kb, ~225kb with a claim gas
// estimate alongside. 512kb keeps ~2.3x headroom — re-measure before lowering.
const MAX_BODY_BYTES = 512 * 1024;

export const rpcRoute: FastifyPluginAsync = async (fastify) => {
  const relay = rpcFactory({
    providers,
    // a request always names its chain: one without it is refused before the relay
    defaultChain: config.DEFAULT_CHAIN,
    fetchRPC: fetchUpstream,
    serverLogger: {
      warn: (message: string) => fastify.log.warn(message),
      error: (message: string) => fastify.log.error(message),
    },
    metrics: { rpcRequestBlocked: metrics.request.rpcRequestBlocked },
    validation: {
      allowedRPCMethods: ALLOWED_METHODS,
      allowedCallAddresses,
      allowedLogsAddresses,
      blockEmptyAddressGetLogs: true,
      maxGetLogsRange: MAX_LOGS_RANGE,
      maxBatchCount: PROVIDER_MAX_BATCH,
      maxResponseSize: MAX_RESPONSE_BYTES,
    },
  });

  fastify.post<{ Querystring: { chainId?: string } }>(
    ROUTES.api.rpc,
    {
      bodyLimit: MAX_BODY_BYTES,
      // Clients read every reply of this route as JSON, so the text of a
      // refusal is wrapped.
      onSend: async (_req, reply, payload) => {
        if (reply.statusCode < 400 || !isPlainText(payload)) return payload;
        reply.type(JSON_CONTENT_TYPE);
        return JSON.stringify({ error: payload });
      },
    },
    async (req, reply) => {
      const query = querySchema.safeParse(req.query);
      if (!query.success) {
        return reply.code(400).send({
          error: 'missing or invalid chainId query parameter',
        });
      }
      const { chainId } = query.data;
      if (!providers[chainId]) {
        return reply.code(400).send({
          error: `chain ${chainId} not configured`,
        });
      }

      const { body } = req;
      const calls = Array.isArray(body) ? body : [body];
      // an empty batch has nothing to check and nothing to ask
      if (calls.length === 0) {
        return reply.code(400).send({ error: 'empty batch' });
      }
      // the relay checks params by position: params by name would pass unchecked
      if (calls.some(hasNamedParams)) {
        metrics.request.rpcRequestBlocked.inc({
          reason: 'params not an array',
        });
        return reply.code(400).send({ error: 'params must be an array' });
      }
      if (calls.some((call) => isRefusedEstimate(call, chainId))) {
        metrics.request.rpcRequestBlocked.inc({
          reason: 'gas estimate not allowed',
        });
        return reply.code(400).send({ error: 'gas estimate not allowed' });
      }

      // eth_call address/method metrics (fire-and-forget, never throws)
      collectRequestAddressMetric({
        calls,
        chainId,
        metrics: metrics.request.ethCallToAddress,
      });

      // the relay sends `req.body` upstream
      req.body = Array.isArray(body)
        ? body.map(limitCallGas)
        : limitCallGas(body);

      // A relayed answer is streamed past the reply hooks: the headers they
      // would add are set here.
      reply.headers(SECURITY_HEADERS);
      await relay(req, reply);
      return reply;
    },
  );
};
