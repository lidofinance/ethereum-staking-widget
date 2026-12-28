import { TOKENS } from 'consts/tokens';

/** ETH and WETH: both spend 1:1 as ETH */
export const isEthLike = (token: string) =>
  token === TOKENS.eth || token === TOKENS.weth;
