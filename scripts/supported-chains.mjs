// The chain env as the whole app reads it: env-dynamics (server and client
// config), the startup checks and the env log. Plain ESM, as next.config
// loads it before any TS

// with DEFAULT_CHAIN unset or not a number
export const DEFAULT_CHAIN_FALLBACK = 560048;

/**
 * @param {string | undefined} value
 * @returns {number}
 */
export const parseDefaultChain = (value) =>
  parseInt(value ?? '', 10) || DEFAULT_CHAIN_FALLBACK;

/**
 * The listed ids in the env's order; an entry that is not a number is dropped
 * @param {string | undefined} value
 * @returns {number[]}
 */
export const parseChainIds = (value) =>
  (value?.split(',') ?? [])
    .map((id) => parseInt(id, 10))
    .filter((id) => Number.isInteger(id));

/**
 * The supported chains as the app needs them, whatever the env order: the
 * default chain first, each chain once
 * @param {number} defaultChain
 * @param {number[]} chainIds
 * @returns {number[]}
 */
export const normalizeSupportedChains = (defaultChain, chainIds) => [
  ...new Set([defaultChain, ...chainIds]),
];

/**
 * @typedef {{
 *   defaultChain: number;
 *   supportedChains: number[];
 *   issues: string[];
 * }} ChainEnv
 */

/**
 * DEFAULT_CHAIN and SUPPORTED_CHAINS, normalized, with what the env got
 * wrong (fixed here) for the startup log
 * @param {Record<string, string | undefined>} env
 * @returns {ChainEnv}
 */
export const enforceChainEnvs = (env) => {
  const defaultChain = parseDefaultChain(env.DEFAULT_CHAIN);
  const raw = env.SUPPORTED_CHAINS;
  const listed = parseChainIds(raw);
  const supportedChains = normalizeSupportedChains(defaultChain, listed);

  const issues = [];
  if (!raw) {
    issues.push(
      `SUPPORTED_CHAINS is not set: only ${defaultChain} is supported`,
    );
  } else {
    const entries = raw.split(',').length;
    if (listed.length !== entries) {
      issues.push(`SUPPORTED_CHAINS has entries that are not numbers: dropped`);
    }
    if (!listed.includes(defaultChain)) {
      issues.push(
        `DEFAULT_CHAIN ${defaultChain} is not in SUPPORTED_CHAINS: added first`,
      );
    } else if (listed[0] !== defaultChain) {
      issues.push(
        `DEFAULT_CHAIN ${defaultChain} is not first in SUPPORTED_CHAINS: moved first`,
      );
    }
    if (new Set(listed).size !== listed.length) {
      issues.push('SUPPORTED_CHAINS has duplicates: each chain is kept once');
    }
  }

  return { defaultChain, supportedChains, issues };
};

/**
 * Logs what the env got wrong; the config fixes it itself, so a wrong
 * deploy shows only here
 * @param {Record<string, string | undefined>} env
 */
export const logChainEnvsWarning = (env) => {
  for (const issue of enforceChainEnvs(env).issues) {
    console.warn(`[chains] ${issue}`);
  }
};
