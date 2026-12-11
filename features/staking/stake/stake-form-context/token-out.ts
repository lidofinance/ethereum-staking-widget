import { keepOrFirst } from 'utils/token-on-chain';

import { isRoutable } from '../stake-routes';
import { STAKE_TOKENS_OUT } from './consts';

import type { StakeFormInputValues, StakeTokenOutValue } from './types';

const tokenOutOrder = ({ token }: StakeTokenOutValue) =>
  STAKE_TOKENS_OUT.indexOf(token);

/** the available tokens some route stakes `tokenIn` into, stETH first */
export const getTokenOutList = (
  tokenIn: StakeFormInputValues['tokenIn'],
  available: readonly StakeTokenOutValue[],
): StakeTokenOutValue[] =>
  available
    .filter((tokenOut) => isRoutable({ tokenIn, tokenOut }))
    .sort((a, b) => tokenOutOrder(a) - tokenOutOrder(b));

/** tokenOut when tokenIn still stakes into it, else the first option */
export const routableTokenOut = (
  { tokenIn, tokenOut }: Pick<StakeFormInputValues, 'tokenIn' | 'tokenOut'>,
  tokensOut: readonly StakeTokenOutValue[],
) => keepOrFirst(tokenOut, getTokenOutList(tokenIn, tokensOut));
