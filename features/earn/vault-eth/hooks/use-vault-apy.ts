import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';
import {
  useVaultApy,
  type VaultApyData,
} from 'features/earn/shared/hooks/use-vault-apy';

import { fetchEthVaultStatsApr } from '../utils';

import type { PublicQuery } from 'modules/web3';

const publicEthVaultApyQuery: PublicQuery<VaultApyData> = {
  queryKey: [ETH_VAULT_QUERY_SCOPE, 'apy'],
  queryFn: fetchEthVaultStatsApr,
  strategy: STRATEGY_CONSTANT,
};

export const useEthVaultApy = () => useVaultApy(publicEthVaultApyQuery);
