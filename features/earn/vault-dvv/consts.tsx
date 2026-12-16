import type { Address } from 'viem';
import type { QueryKey } from '@tanstack/react-query';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ACCOUNT_READ_QUERY_KEYS } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

// Pure (server-importable) values live in consts-data.ts; re-exported here
// so frontend import sites keep working unchanged.
export * from './consts-data';

export const DVV_TOKEN_SYMBOL = TOKEN_SYMBOLS.dvsteth;

// Reads a DVV tx changes: its own and the EarnETH ones, where DVstETH is an
// upgrade asset. The account reads cover the ERC-20 balances
export const DVV_REFETCH_SCOPE: readonly QueryKey[] = [
  earnKeys.dvv.all,
  earnKeys.ethVault.all,
  ...ACCOUNT_READ_QUERY_KEYS,
];

export const OBOL_TOKEN_SYMBOL = 'OBOL';
export const SSV_TOKEN_SYMBOL = 'SSV';

export const MELLOW_POINT_SYMBOL = 'Mellow';

export const SSV_CLAIM_URL = (address: Address) =>
  `https://www.ssvrewards.com/?address=${address.toLowerCase()}&tab=lido`;

export const OBOL_CLAIM_URL = (address: Address) =>
  `https://launchpad.obol.org/cluster/list/?address=${address.toLowerCase()}/`;

export const DVV_STATS_ORIGIN = 'https://api.mellow.finance';
export const DVV_APR_ENDPOINT = `${DVV_STATS_ORIGIN}/v1/vaults`;

export const DVV_VAULT_DESCRIPTION =
  'Lido DVV provides staking rewards boosted by Distributed Validator Technology incentives while supporting Lido Node Operator decentralization.';
