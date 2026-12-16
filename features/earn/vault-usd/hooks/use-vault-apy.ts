import { STRATEGY_CONSTANT } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';
import {
  useVaultApy,
  type VaultApyData,
} from 'features/earn/shared/hooks/use-vault-apy';

import { fetchUsdVaultStatsApr } from '../utils';

import type { PublicQuery } from 'modules/query';

const publicUsdVaultApyQuery: PublicQuery<VaultApyData> = {
  queryKey: earnKeys.usdVault.apy(),
  queryFn: fetchUsdVaultStatsApr,
  strategy: STRATEGY_CONSTANT,
};

export const useUsdVaultApy = () => useVaultApy(publicUsdVaultApyQuery);
