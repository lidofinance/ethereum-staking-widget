import type { QueryKey } from '@tanstack/react-query';

import { readStethHoldings } from '../../../../utils';
import type {
  StakeRouteSubmitTools,
  StakeWalletDeps,
  StakeRoutePair,
} from '../../types';

export const isSameChain = ({ tokenIn, tokenOut }: StakeRoutePair) =>
  tokenIn.chainId === tokenOut.chainId;

/** a stake route's context key deps: the pair, the account and AA */
export const routeContextKeyDeps = ({
  tokenIn,
  tokenOut,
  account,
  isAA,
}: StakeWalletDeps): QueryKey => [{ tokenIn, tokenOut, account, isAA }];

/**
 * stETH holdings before an L1 stake, for the success banner: a failed read
 * gives none, it never stops the stake
 */
export const readHoldingsBefore = (
  { wagmiConfig, account }: StakeRouteSubmitTools,
  chainId: number,
) => readStethHoldings(wagmiConfig, chainId, account).catch(() => undefined);
