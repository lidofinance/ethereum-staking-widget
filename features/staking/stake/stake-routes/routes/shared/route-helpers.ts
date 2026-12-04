import type { QueryKey } from '@tanstack/react-query';

import type { StakeWalletDeps, StakeRoutePair } from '../../types';

export const isSameChain = ({ tokenIn, tokenOut }: StakeRoutePair) =>
  tokenIn.chainId === tokenOut.chainId;

/** a stake route's context key deps: the pair, the account and AA */
export const routeContextKeyDeps = ({
  tokenIn,
  tokenOut,
  account,
  isAA,
}: StakeWalletDeps): QueryKey => [{ tokenIn, tokenOut, account, isAA }];
