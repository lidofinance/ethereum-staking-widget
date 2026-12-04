import { isSupportedL2Chain } from 'consts/chains';
import { TOKENS } from 'consts/tokens';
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
} from '../../../../utils';
import type { StakeRoute } from '../../types';
import { isSameChain, routeContextKeyDeps } from '../shared';

import { submitWrapEth } from './submit';

/**
 * L1: ETH (or WETH, unwrapped first) straight into wstETH: wstETH stakes
 * and wraps, with referral
 */
export const wrapEthRoute: StakeRoute<WrapEthContext, ShareTotals> = {
  id: 'wrap-eth',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.stakingStart,
    finish: MATOMO_TX_EVENTS_TYPES.stakingFinish,
  },
  ui: { submitLabel: 'Stake' },

  matches: (pair) =>
    isSameChain(pair) &&
    !isSupportedL2Chain(pair.tokenIn.chainId) &&
    // the SDK knows the staker on some L1s only: elsewhere no wstETH option
    hasWstethReferralStaker(pair.tokenIn.chainId) &&
    isEthLike(pair.tokenIn.token) &&
    pair.tokenOut.token === TOKENS.wsteth,

  // staking gives stETH 1:1 for ETH; wstETH mints its shares of it, by
  // the contract's share math on the chain's totals
  publicRateQuery: ({ wagmiConfig, tokenIn }) =>
    shareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount) => ({ amountOut: wstethBySteth(totals, amount) }),
  // the ETH is staked on the way
  publicStatusQuery: stakeLimitStatusQuery,
  getStatusChecks: stakeLimitChecks,

  walletContextQuery: (deps) => ({
    contextQueryKeyDeps: routeContextKeyDeps(deps),
    queryFn: () => readWrapEthContext(deps),
  }),
  getMaxAmount: wrapEthMaxAmount,
  getSchema: wrapEthSchema,

  submit: submitWrapEth,
};
