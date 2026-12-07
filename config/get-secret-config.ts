import getConfigNext from 'next/config';
import { parseDefaultChain } from 'scripts/supported-chains.mjs';
import { type Modify, toBoolean } from './helpers';

const { serverRuntimeConfig } = getConfigNext();

export type SecretConfigType = Modify<
  typeof serverRuntimeConfig,
  {
    defaultChain: number;

    rpcUrls_1: [string, ...string[]];
    rpcUrls_17000: [string, ...string[]];
    rpcUrls_560048: [string, ...string[]];
    rpcUrls_11155111: [string, ...string[]];

    rpcUrls_10: [string, ...string[]];
    rpcUrls_11155420: [string, ...string[]];

    rpcUrls_130: [string, ...string[]];
    rpcUrls_1301: [string, ...string[]];

    rpcUrls_8453: [string, ...string[]];
    rpcUrls_59144: [string, ...string[]];
    rpcUrls_42161: [string, ...string[]];

    // Dynamic keys like rpcUrls_<number>
    [key: `rpcUrls_${number}`]: string[];

    cspReportOnly: boolean;

    rateLimit: number;
    rateLimitTimeFrame: number;
  }
>;

// 'getSecretConfig()' is required for the backend side.
// We can't merge with 'getPreConfig()' because we want to split responsibility
//
// Also you can note that 'getSecretConfig' is just a proxy for 'serverRuntimeConfig'
// because we want similar approach with 'getConfig'
export const getSecretConfig = (): SecretConfigType => {
  return {
    ...serverRuntimeConfig,

    // parsed as env-dynamics does
    defaultChain: parseDefaultChain(serverRuntimeConfig.defaultChain),

    // Hack: in the current implementation we can treat an empty array as a "tuple" (conditionally)
    rpcUrls_1: (serverRuntimeConfig.rpcUrls_1?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_17000: (serverRuntimeConfig.rpcUrls_17000?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_560048: (serverRuntimeConfig.rpcUrls_560048?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_11155111: (serverRuntimeConfig.rpcUrls_11155111?.split(',') ??
      []) as [string, ...string[]],

    rpcUrls_10: (serverRuntimeConfig.rpcUrls_10?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_11155420: (serverRuntimeConfig.rpcUrls_11155420?.split(',') ??
      []) as [string, ...string[]],

    rpcUrls_130: (serverRuntimeConfig.rpcUrls_130?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_1301: (serverRuntimeConfig.rpcUrls_1301?.split(',') ?? []) as [
      string,
      ...string[],
    ],

    rpcUrls_8453: (serverRuntimeConfig.rpcUrls_8453?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_59144: (serverRuntimeConfig.rpcUrls_59144?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    rpcUrls_42161: (serverRuntimeConfig.rpcUrls_42161?.split(',') ?? []) as [
      string,
      ...string[],
    ],
    cspReportOnly: toBoolean(serverRuntimeConfig.cspReportOnly),

    rateLimit: Number(serverRuntimeConfig.rateLimit) || 100,
    rateLimitTimeFrame: Number(serverRuntimeConfig.rateLimitTimeFrame) || 60, // 1 minute;
  };
};

export const secretConfig = getSecretConfig();
