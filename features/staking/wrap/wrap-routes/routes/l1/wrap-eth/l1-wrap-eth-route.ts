import { isSupportedL2Chain } from 'consts/chains';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';

import {
  hasWstethReferralStaker,
  isEthLike,
  readWrapEthContext,
  shareTotalsQuery,
  stakeLimitChecks,
  stakeLimitStatusQuery,
  wrapEthMaxAmount,
  wrapEthSchema,
  wstethBySteth,
  type ShareTotals,
  type WrapEthContext,
} from '../../../../../utils';
import type { WrapRoute } from '../../../types';
import { readBalanceOut, routeContextKeyDeps } from '../../shared';

import { submitL1WrapEth } from './submit';

type L1WrapEthContext = WrapEthContext & {
  balanceOut: bigint;
};

/**
 * L1: ETH (WETH unwrapped first) into wstETH via the referral staker; the
 * flow is shared with stake's wrap-eth (utils/staking/wrap-eth)
 */
export const l1WrapEthRoute: WrapRoute<L1WrapEthContext, ShareTotals> = {
  id: 'l1-wrap-eth',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.wrapStart,
    finish: MATOMO_TX_EVENTS_TYPES.wrapFinish,
  },
  ui: { submitLabel: 'Wrap' },

  matches: ({ tokenIn }) =>
    !isSupportedL2Chain(tokenIn.chainId) &&
    // the SDK knows the staker on some L1s only: elsewhere no ETH option
    hasWstethReferralStaker(tokenIn.chainId) &&
    isEthLike(tokenIn.token),

  // staking gives stETH 1:1 for ETH; wstETH mints its shares of it
  publicRateQuery: ({ wagmiConfig, tokenIn }) =>
    shareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount) => ({
    amountOut: wstethBySteth(totals, amount),
    stethAmount: amount,
  }),
  // the ETH is staked on the way
  publicStatusQuery: stakeLimitStatusQuery,
  getStatusChecks: stakeLimitChecks,

  walletContextQuery: (deps) => ({
    contextQueryKeyDeps: routeContextKeyDeps(deps),
    queryFn: async () => {
      const [context, balanceOut] = await Promise.all([
        readWrapEthContext(deps),
        readBalanceOut(deps),
      ]);
      return { ...context, balanceOut };
    },
  }),
  getMaxAmount: wrapEthMaxAmount,
  getInfo: (context) => ({ balanceOut: context.balanceOut }),
  getSchema: wrapEthSchema,

  submit: submitL1WrapEth,
};
