import { isSupportedL2Chain } from 'consts/chains';
import { UNWRAP_GAS_LIMIT } from 'consts/tx';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';

import {
  shareTotalsQuery,
  stethByWsteth,
  type ShareTotals,
} from '../../../../../utils';
import { isUnwrap } from '../../../tokens';
import type { WrapRoute } from '../../../types';
import {
  tokenConvertContextQuery,
  tokenConvertMaxAmount,
  tokenConvertSchema,
  type TokenConvertContext,
} from '../../shared';

import { submitL1Unwrap } from './submit';

/** L1: wstETH back into stETH; wstETH burns the caller's own, no approval */
export const l1UnwrapRoute: WrapRoute<TokenConvertContext, ShareTotals> = {
  id: 'l1-unwrap',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.unwrapStart,
    finish: MATOMO_TX_EVENTS_TYPES.unwrapFinish,
  },
  ui: { submitLabel: 'Unwrap' },

  matches: ({ tokenIn }) =>
    !isSupportedL2Chain(tokenIn.chainId) && isUnwrap(tokenIn),

  // the stETH its shares are worth, by the share math on the chain's totals
  publicRateQuery: ({ wagmiConfig, tokenIn }) =>
    shareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount) => {
    const amountOut = stethByWsteth(totals, amount);
    return { amountOut, stethAmount: amountOut };
  },

  walletContextQuery: (deps) =>
    tokenConvertContextQuery(deps, { gasLimit: UNWRAP_GAS_LIMIT }),
  getMaxAmount: tokenConvertMaxAmount,
  getInfo: (context) => ({ balanceOut: context.balanceOut }),
  getSchema: tokenConvertSchema,

  submit: submitL1Unwrap,
};
