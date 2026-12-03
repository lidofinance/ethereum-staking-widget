import { useConfig } from 'config';
import type { ManifestConfigDexIntegration } from 'config/external-config';
import { isSupportedL2Chain } from 'consts/chains';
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
    /**
     * the swap is on offer on the dapp chain: on L1 as the switch says, on
     * an L2 only where the integration swaps (it would open on L1 elsewhere)
     */
    isAvailable: enabled && (!isSupportedL2Chain(chainId) || isOnDexChain),
  };
};
