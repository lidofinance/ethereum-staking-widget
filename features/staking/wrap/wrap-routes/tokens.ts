import { TOKENS } from 'consts/tokens';

import type { TokenOnChain } from 'utils/token-on-chain';

/** what the wrap form takes: wstETH unwraps, the rest wraps into it */
export const WRAP_TOKENS_IN = [
  TOKENS.eth,
  TOKENS.weth,
  TOKENS.steth,
  TOKENS.wsteth,
] as const;

export const isUnwrap = ({ token }: TokenOnChain) => token === TOKENS.wsteth;

/** what converting tokenIn gives, on its chain: stETH for wstETH, else wstETH */
export const getWrapTokenOut = (tokenIn: TokenOnChain) => ({
  token: isUnwrap(tokenIn) ? TOKENS.steth : TOKENS.wsteth,
  chainId: tokenIn.chainId,
});
