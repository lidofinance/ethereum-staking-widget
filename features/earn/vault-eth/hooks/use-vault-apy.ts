import { STRATEGY_CONSTANT } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';
import {
  useVaultApy,
  type VaultApyData,
} from 'features/earn/shared/hooks/use-vault-apy';

import { fetchEthVaultStatsApr } from '../utils';

import type { PublicQuery } from 'modules/query';

const publicEthVaultApyQuery: PublicQuery<VaultApyData> = {
  queryKey: earnKeys.ethVault.apy(),
  queryFn: fetchEthVaultStatsApr,
  strategy: STRATEGY_CONSTANT,
};

export const useEthVaultApy = () => useVaultApy(publicEthVaultApyQuery);
