import { TOKENS } from 'consts/tokens';
import { useCowswapRate } from 'modules/dexes/cowswap';

import { useWithdrawalDex } from './use-withdrawal-dex';

/** stETH -> ETH on the network the swap opens on, before fees, 18 decimals */
export const useCowswapStethRate = () =>
  useCowswapRate({
    chainId: useWithdrawalDex().swapChainId,
    sellToken: TOKENS.steth,
    buyToken: TOKENS.eth,
  });
