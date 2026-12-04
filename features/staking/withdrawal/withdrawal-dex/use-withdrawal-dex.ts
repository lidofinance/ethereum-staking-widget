import { useConfig } from 'config';
import type { ManifestConfigDexIntegration } from 'config/external-config';
import { useDappStatus } from 'modules/web3';

import { WITHDRAWALS_COWSWAP_PROFILE } from './cowswap-profile';

// the chains each integration swaps on
const INTEGRATION_CHAIN_IDS: {
  [key in ManifestConfigDexIntegration]: readonly number[];
} = {
  cowswap: WITHDRAWALS_COWSWAP_PROFILE.chainIds,
};

export const useWithdrawalDex = () => {
  const { enabled, integration } =
    useConfig().externalConfig.products.stake.withdrawals.dex;
  const { chainId } = useDappStatus();
  const isOnDexChain = INTEGRATION_CHAIN_IDS[integration].includes(chainId);

  return {
    enabled,
    integration,
    /** on offer only where the integration swaps, not on testnets either */
    isAvailable: enabled && isOnDexChain,
  };
};
