import { z } from 'zod';
import { CHAINS, CHAIN_ID } from 'consts/chains';

import { enforceChainEnvs } from '../../scripts/supported-chains.mjs';

const EL_RPC_SCHEMA = Object.values(CHAINS).reduce(
  (acc, c: CHAIN_ID) => {
    acc[`EL_RPC_URLS_${c}` as const] = z
      .string()
      .optional()
      .transform(
        (v): string[] =>
          v
            ?.split(',')
            .map((s) => s.trim())
            .filter(Boolean) || [],
      );
    return acc;
  },
  {} as { [key in `EL_RPC_URLS_${CHAIN_ID}`]: z.ZodType<string[]> },
);

/**
 * Server-side config: secrets and RPC URLs that must never reach the client.
 * Replaces the `serverRuntimeConfig` block from next.config.mjs +
 * `config/get-secret-config.ts`.
 *
 * One EL_RPC_URLS_<chainId> key per entry of CHAINS (consts/chains).
 *
 * All RPC URL lists are comma-separated; consumers split.
 */
const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  // Rate limit (global, IP-based). RATE_LIMIT_TIME_FRAME is in SECONDS —
  // the long-standing `.env` convention; multiplied by 1000 at register.
  RATE_LIMIT: z.coerce.number().int().min(1).default(100),
  RATE_LIMIT_TIME_FRAME: z.coerce.number().int().min(1).default(60),

  // Chain selection, normalized in load() the same way as the client env
  DEFAULT_CHAIN: z.number().int(),
  SUPPORTED_CHAINS: z.array(z.number().int()),

  ...EL_RPC_SCHEMA,

  // External services
  ETH_API_BASE_PATH: z.string().optional(),
  REWARDS_BACKEND: z.string().optional(),
  // sent upstream as the Authorization header value
  P2P_LAMBDA_API_KEY: z.string().optional(),
  // "all" or a comma list of positions, rewards, history; anything else turns all off
  P2P_LAMBDA_DISABLED: z.string().optional(),
  VALIDATION_SERVICE_BASE_PATH: z.string().optional(),
  // blank counts as unset, same as the startup check
  VALIDATION_FILE_PATH: z
    .string()
    .optional()
    .transform((v) => v?.trim() || undefined),
  // Manifest file mounted into the container (e.g. k8s configmap); presence
  // makes it the manifest source of truth (no remote fetch). Trimmed so a
  // whitespace-only env behaves like an unset one, same as the startup check.
  CONFIG_MANIFEST_PATH: z
    .string()
    .optional()
    .transform((v) => v?.trim() || undefined),

  // CSP
  CSP_TRUSTED_HOSTS: z.string().optional(),
  CSP_REPORT_URI: z.string().optional(),
  CSP_REPORT_ONLY: z.string().optional(),

  // QA helpers (never set in production). ENABLE_QA_HELPERS gates
  // QA_GEO_COUNTRY, which stands in for the Cloudflare country header on
  // stands that do not sit behind Cloudflare — see routes/geo.ts. Boolean
  // semantics match config/client-env-manifest.ts `toBoolean` ('true'/'1' → true).
  ENABLE_QA_HELPERS: z
    .string()
    .optional()
    .transform((v) => v?.toLowerCase() === 'true' || v === '1'),
  QA_GEO_COUNTRY: z.string().optional(),

  // Observability
  COLLECT_METRICS: z.coerce.boolean().default(true),

  // Operational
  MANIFEST_OVERRIDE: z.string().optional(),
  DEVNET_OVERRIDES: z.string().optional(),
  LEND_DEPLOYMENT: z.string().optional(),
});

export type ServerConfig = z.infer<typeof envSchema>;

/**
 * `config/groups/web3.ts` `PROVIDER_MAX_BATCH` — the browser SDK batches at
 * most 20 calls, so anything larger is not our client.
 */
export const PROVIDER_MAX_BATCH = 20;

const load = (): ServerConfig => {
  const { defaultChain, supportedChains } = enforceChainEnvs(process.env);
  const parsed = envSchema.safeParse({
    ...process.env,
    DEFAULT_CHAIN: defaultChain,
    SUPPORTED_CHAINS: supportedChains,
  });
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid server config:\n${issues}`);
  }
  return parsed.data;
};

export const config = load();

export const rpcProvidersUrls: Record<number, string[]> = Object.values(
  CHAINS,
).reduce(
  (acc, chainId: CHAIN_ID) => {
    acc[chainId] = config[`EL_RPC_URLS_${chainId}` as const];
    return acc;
  },
  {} as Record<number, string[]>,
);
