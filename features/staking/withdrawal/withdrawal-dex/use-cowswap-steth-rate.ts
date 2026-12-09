import { TOKENS } from 'consts/tokens';
import { useDappStatus } from 'modules/web3';
import { useCowswapRate } from 'modules/dexes/cowswap';

/** stETH -> ETH on the dapp chain, before fees, 18 decimals */
export const useCowswapStethRate = () =>
  useCowswapRate({
    chainId: useDappStatus().chainId,
    sellToken: TOKENS.steth,
    buyToken: TOKENS.eth,
  });
