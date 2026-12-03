import type { QueryKey } from '@tanstack/react-query';

import type { StakeRouteDeps, StakeRoutePair } from '../../types';

export const isSameChain = ({ tokenIn, tokenOut }: StakeRoutePair) =>
  tokenIn.chainId === tokenOut.chainId;

/** a stake route's context key deps: the pair, the account and AA */
export const routeContextKeyDeps = ({
  tokenIn,
  tokenOut,
  account,
  isAA,
}: StakeRouteDeps): QueryKey => [{ tokenIn, tokenOut, account, isAA }];
