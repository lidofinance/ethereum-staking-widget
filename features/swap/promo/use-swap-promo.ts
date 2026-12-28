import { useConfig } from 'config';
import { SWAP_PATH } from 'consts/urls';

import { useSwapChainIds } from '../hooks';

/** Swap as other features promote it: whether it is offered on a chain, its page */
export const useSwapPromo = (chainId: number) => {
  // off as a product in IPFS and Ledger Live
  const isProductOn = !useConfig().externalConfig.products.swap.disabled;
  const isOnChain = useSwapChainIds().includes(chainId);
  return { isAvailable: isProductOn && isOnChain, href: SWAP_PATH };
};
