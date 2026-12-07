import { enforceChainEnvs } from './scripts/supported-chains.mjs';

/**
 * Convert to bool:
 * - true to true
 * - 'true' to true
 * - 1 to true
 * - '1' to true
 * - another values to false
 * @returns {Boolean}
 */
const toBoolean = (val) => {
  return !!(
    val?.toLowerCase?.() === 'true' ||
    val === true ||
    Number.parseInt(val, 10) === 1
  );
};

/** @type boolean */
export const isProd = toBoolean(process.env.IS_PROD);

/** @type boolean */
export const ipfsMode = toBoolean(process.env.IPFS_MODE);

/** @type string */
export const selfOrigin = process.env.SELF_ORIGIN || 'https://stake.lido.fi';
// Fix in the build time (build time don't have env vars)

/** @type string */
export const rootOrigin = process.env.ROOT_ORIGIN || 'https://lido.fi';
// Fix in the build time (build time don't have env vars)

/** @type string */
export const docsOrigin = process.env.DOCS_ORIGIN || 'https://docs.lido.fi';
// Fix in the build time (build time don't have env vars)

/** @type string */
export const helpOrigin = process.env.HELP_ORIGIN || 'https://help.lido.fi';
// Fix in the build time (build time don't have env vars)

/** @type string */
export const researchOrigin =
  process.env.RESEARCH_ORIGIN || 'https://research.lido.fi';
// Fix in the build time (build time don't have env vars)

/** @type string */
export const blogOrigin = process.env.BLOG_ORIGIN || 'https://blog.lido.fi';
// Fix in the build time (build time don't have env vars)

// the default chain first, each chain once, whatever the env order: see
// scripts/supported-chains.mjs (the startup log says what it fixed)
const chainEnv = enforceChainEnvs({
  DEFAULT_CHAIN: process.env.DEFAULT_CHAIN,
  SUPPORTED_CHAINS: process.env?.SUPPORTED_CHAINS,
});
/** @type number */
export const defaultChain = chainEnv.defaultChain;
/** @type number[] */
export const supportedChains = chainEnv.supportedChains;
// Keep fallback as in 'config/get-secret-config.ts'
/** @type string | undefined */
export const manifestOverride = process.env.MANIFEST_OVERRIDE;

/** @type string[] */
export const prefillUnsafeElRpcUrls1 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_1?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls17000 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_17000?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls560048 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_560048?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls11155111 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_11155111?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls10 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_10?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls11155420 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_11155420?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls130 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_130?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls1301 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_1301?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls8453 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_8453?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls59144 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_59144?.split(',') ?? [];
/** @type string[] */
export const prefillUnsafeElRpcUrls42161 =
  process.env.PREFILL_UNSAFE_EL_RPC_URLS_42161?.split(',') ?? [];

/** @type boolean */
export const enableQaHelpers = toBoolean(process.env.ENABLE_QA_HELPERS);

/**
 * Replaces the Cloudflare country header on environments that do not sit
 * behind Cloudflare (local dev, test setups). Ignored unless
 * ENABLE_QA_HELPERS is on, so it has no effect in production.
 *
 * @type string
 */
export const qaGeoCountry = process.env.QA_GEO_COUNTRY;

/** @type string */
export const walletconnectProjectId = process.env.WALLETCONNECT_PROJECT_ID;

/** @type string */
export const matomoHost = process.env.MATOMO_URL;

/** @type string */
export const ethAPIBasePath = process.env.ETH_API_BASE_PATH;

/** @type string */
export const wqAPIBasePath = process.env.WQ_API_BASE_PATH;

/** @type string */
export const cowswapWidgetBaseUrl = process.env.COWSWAP_WIDGET_BASE_URL;

/** @type string */
export const rewardsBackendBasePath = process.env.REWARDS_BACKEND_BASE_PATH;

/** @type boolean */
// REWARDS_BACKEND is a server secret: only whether it is set reaches the browser
export const rewardsApiEnabled = !!process.env.REWARDS_BACKEND;

/** @type string */
export const devnetOverrides = process.env.DEVNET_OVERRIDES;

/** @type boolean */
export const addressApiValidationEnabled =
  !!process.env.VALIDATION_SERVICE_BASE_PATH;

/** @type string */
export const validationFilePath = process.env.VALIDATION_FILE_PATH;

/** @type boolean */
// CONFIG_MANIFEST_PATH is a file path, so presence check, not toBoolean
export const useConfigManifestFile = Boolean(process.env.CONFIG_MANIFEST_PATH);
