import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import {
  useVaultApy,
  type VaultApyData,
} from 'features/earn/shared/hooks/use-vault-apy';

import { USD_VAULT_QUERY_SCOPE } from '../consts';
import { fetchUsdVaultStatsApr } from '../utils';

import type { PublicQuery } from 'modules/web3';

const publicUsdVaultApyQuery: PublicQuery<VaultApyData> = {
  queryKey: [USD_VAULT_QUERY_SCOPE, 'apy'],
  queryFn: fetchUsdVaultStatsApr,
  strategy: STRATEGY_CONSTANT,
};

export const useUsdVaultApy = () => useVaultApy(publicUsdVaultApyQuery);
