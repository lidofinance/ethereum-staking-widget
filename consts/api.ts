import { config } from 'config';

export const API_ROUTES = {
  RPC: 'api/rpc',
  METRICS: 'api/metrics',
  REWARDS: 'api/rewards',
  VALIDATION: 'api/validation',
  CONFIG_MANIFEST: 'api/config-manifest',
  GEO: 'api/geo',
  PORTFOLIO_POSITIONS: 'api/portfolio/positions',
  PORTFOLIO_REWARDS: 'api/portfolio/rewards',
  PORTFOLIO_TRANSACTIONS: 'api/portfolio/transactions',
} as const;

export type API_ROUTES = (typeof API_ROUTES)[keyof typeof API_ROUTES];

/**
 * Absolute path to an own API route. Built from `basePath` instead of a bare
 * relative string so the URL does not depend on the depth of the page the
 * request is made from.
 */
export const getApiPath = (route: API_ROUTES): string =>
  `${config.basePath ?? ''}/${route}`;

export const ETH_API_ROUTES = {
  ETH_APR: '/v1/protocol/eth/apr/last',
  ETH_PRICE: '/v1/protocol/eth/price',
  STETH_STATS: '/v1/protocol/steth/stats',
  STETH_SMA_APR: '/v1/protocol/steth/apr/sma',
  STETH_APR: '/v1/protocol/steth/apr',
} as const;

export type ETH_API_ROUTES =
  (typeof ETH_API_ROUTES)[keyof typeof ETH_API_ROUTES];

export const getEthApiPath = (
  endpoint: ETH_API_ROUTES,
  params?:
    string | string[][] | Record<string, string> | URLSearchParams | undefined,
): string | undefined => {
  if (!config.ethAPIBasePath) {
    return undefined;
  }

  let search = new URLSearchParams(params).toString();
  search = search ? '?' + search : '';
  return config.ethAPIBasePath + endpoint + search;
};
