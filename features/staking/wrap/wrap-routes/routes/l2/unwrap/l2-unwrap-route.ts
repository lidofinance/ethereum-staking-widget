import { isSupportedL2WrapChain } from 'consts/chains';
import { STETH_L2_APPROVE_GAS_LIMIT, UNWRAP_L2_GAS_LIMIT } from 'consts/tx';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';

import { stethByWsteth, type ShareTotals } from '../../../../../utils';
import { isUnwrap } from '../../../tokens';
import type { WrapRoute } from '../../../types';
import {
  l2ShareTotalsQuery,
  tokenConvertContextQuery,
  tokenConvertMaxAmount,
  tokenConvertSchema,
  type TokenConvertContext,
} from '../../shared';

import { submitL2Unwrap } from './submit';

/**
 * L2: wstETH into bridged stETH. Bridged stETH wraps wstETH, so this is its
 * wrap: the stETH contract pulls the wstETH, approved first
 */
export const l2UnwrapRoute: WrapRoute<TokenConvertContext, ShareTotals> = {
  id: 'l2-unwrap',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.unwrapStart,
    finish: MATOMO_TX_EVENTS_TYPES.unwrapFinish,
  },
  ui: { submitLabel: 'Unwrap' },

  matches: ({ tokenIn }) =>
    isSupportedL2WrapChain(tokenIn.chainId) && isUnwrap(tokenIn),

  rateQuery: ({ wagmiConfig, tokenIn }) =>
    l2ShareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount) => {
    const amountOut = stethByWsteth(totals, amount);
    return { amountOut, stethAmount: amountOut };
  },

  // the approval may be needed: counted in, as the upper bound
  contextQuery: (deps) =>
    tokenConvertContextQuery(
      deps,
      STETH_L2_APPROVE_GAS_LIMIT + UNWRAP_L2_GAS_LIMIT,
    ),
  getMaxAmount: tokenConvertMaxAmount,
  getInfo: (context) => ({ balanceOut: context.balanceOut }),
  getSchema: tokenConvertSchema,

  submit: submitL2Unwrap,
};
