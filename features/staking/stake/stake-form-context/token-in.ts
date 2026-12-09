import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { isOneOf } from 'utils/is-one-of';

import { STAKE_TOKENS_IN } from './consts';
import { getTokenOutList } from './token-out';

import type { TokenOnChain } from 'utils/token-on-chain';
import type { StakeFormInputValues, StakeTokenOutValue } from './types';

export const isStakeTokenIn = isOneOf(STAKE_TOKENS_IN);

type StakeTokenIn = StakeFormInputValues['tokenIn'];

/** ETH on the default chain: where the form starts, and falls back to */
export const DEFAULT_TOKEN_IN: StakeTokenIn = {
  token: TOKENS.eth,
  chainId: config.defaultChain,
};

export const isTokenInRoutable = (
  { token, chainId }: TokenOnChain,
  tokensOut: readonly StakeTokenOutValue[],
) =>
  isStakeTokenIn(token) &&
  getTokenOutList({ token, chainId }, tokensOut).length > 0;

/**
 * tokenIn when some route takes it, else the default. The same object when
 * nothing changes, so a normalization settles
 */
export const routableTokenIn = (
  tokenIn: StakeTokenIn,
  tokensOut: readonly StakeTokenOutValue[],
) =>
  isTokenInRoutable(tokenIn, tokensOut) ||
  !isTokenInRoutable(DEFAULT_TOKEN_IN, tokensOut)
    ? tokenIn
    : DEFAULT_TOKEN_IN;
