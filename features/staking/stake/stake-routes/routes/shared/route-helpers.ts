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

// a slow RPC must not hold the wallet prompt for a banner
const HOLDINGS_READ_TIMEOUT_MS = 3_000;

/**
 * stETH holdings before a stake, for the success banner: a failed or slow
 * read gives none, it never stops or delays the stake
 */
export const readHoldingsBefore = (
  { wagmiConfig, account }: StakeRouteSubmitTools,
  chainId: number,
) =>
  Promise.race([
    readStethHoldings(wagmiConfig, chainId, account),
    new Promise<undefined>((resolve) =>
      setTimeout(() => resolve(undefined), HOLDINGS_READ_TIMEOUT_MS),
    ),
  ]).catch(() => undefined);
