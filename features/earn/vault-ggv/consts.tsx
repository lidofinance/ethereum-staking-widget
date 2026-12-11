import { maxUint24, parseEther } from 'viem';
import { TOKEN_SYMBOLS } from 'consts/tokens';

// Pure (server-importable) values live in consts-data.ts; re-exported here
// so frontend import sites keep working unchanged.
export * from './consts-data';

export const GGV_TOKEN_SYMBOL = TOKEN_SYMBOLS.gg;

// The first item of all GGV query keys. Refetch uses it to update all of them.
export const GGV_QUERY_SCOPE = 'ggv';

export const MAX_REQUEST_DEADLINE = Number(maxUint24);

export const GGV_VAULT_DESCRIPTION =
  'Lido GGV (Golden Goose Vault) utilizes tried and tested strategies with premier DeFi protocols for increased rewards on deposits of ETH or (w)stETH.';

export const GGV_START_DATE = new Date('2025-09-03');

export const GGV_INCENTIVES = [
  parseEther('57.5'),
  parseEther('32'),
  parseEther('38.5'),
];

export const GGV_STATS_ORIGIN = 'https://api.sevenseas.capital';
