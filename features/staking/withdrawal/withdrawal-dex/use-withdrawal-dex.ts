import { useConfig } from 'config';
import type { ManifestConfigDexIntegration } from 'config/external-config';
import { getWidgetChainId } from 'modules/dexes/cowswap';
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
  const { chainId, isTestnet } = useDappStatus();
  const chainIds = INTEGRATION_CHAIN_IDS[integration];

  return {
    integration,
    /** off only by the remote switch: on another chain the swap offers its own networks */
    isAvailable: enabled,
    chainIds,
    /** where the swap opens: the app's chain, else Ethereum (Sepolia on testnets) */
    swapChainId: getWidgetChainId({ chainId, chainIds, isTestnet }),
  };
};
