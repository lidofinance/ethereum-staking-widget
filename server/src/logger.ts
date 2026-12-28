import { satanizer, commonPatterns } from '@lidofinance/satanizer';

import { config, rpcProvidersUrls } from './config.js';
import { clampArgs } from './utils/clamp-log-args.js';
import {
  summarizeHttpArgs,
  type LoggedReply,
  type LoggedRequest,
} from './utils/summarize-http-args.js';
import { getRpcUrlPatterns } from './utils/rpc-url-log-patterns.js';

/**
 * Secret masking for pino logs — port of `next-logger.config.cjs`.
 *
 * Every URL in `EL_RPC_URLS_*` typically embeds a provider API key; if one
 * leaks into a log line (upstream error objects include the URL) it must be
 * masked. Comma-split so each URL becomes its own pattern; otherwise
 * satanizer only matches the full concatenation.
 *
 * Wired as a pino `logMethod` hook via Fastify's logger options. NB: the
 * hook does NOT cover `console.*` — those sites must mask explicitly via
 * `utils/masked-error.ts`.
 */
const RPC_URL_VALUES = [
  ...new Set([
    ...Object.values(rpcProvidersUrls).flatMap((value) =>
      (value ?? []).map((url) => url.trim()).filter(Boolean),
    ),
    ...getRpcUrlPatterns(),
  ]),
];

// the P2P key is sent as a header and must not reach a log line either
const patterns = [
  ...commonPatterns,
  ...RPC_URL_VALUES,
  config.P2P_LAMBDA_API_KEY?.trim(),
].filter(Boolean);
export const mask = satanizer(patterns);

export const loggerOptions = {
  level: config.NODE_ENV === 'production' ? 'info' : 'debug',
  // Fastify's own would add the host and the client IP
  serializers: {
    req: ({ method, url }: LoggedRequest) => ({ method, url }),
    res: ({ statusCode }: LoggedReply) => ({ statusCode }),
  },
  formatters: {
    level(label: string) {
      return { level: label };
    },
  },
  hooks: {
    // Cap arguments before masking — masking cost grows faster than linearly
    // with payload size. See utils/clamp-log-args.ts for the limits.
    logMethod(
      this: unknown,
      inputArgs: unknown[],
      method: (...args: unknown[]) => void,
    ) {
      return method.apply(this, mask(clampArgs(summarizeHttpArgs(inputArgs))));
    },
  },
};
