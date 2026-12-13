import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';
import { useVaultApy } from 'features/earn/shared/hooks/use-vault-apy';

import { fetchEthVaultStatsApr } from '../utils';

export const useEthVaultApy = () => {
  return useVaultApy({
    queryScope: ETH_VAULT_QUERY_SCOPE,
    queryFn: fetchEthVaultStatsApr,
  });
};
