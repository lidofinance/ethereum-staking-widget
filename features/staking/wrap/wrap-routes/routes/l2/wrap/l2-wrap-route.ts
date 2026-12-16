import { isSupportedL2WrapChain } from 'consts/chains';
import { WRAP_L2_GAS_LIMIT } from 'consts/tx';
import { TOKENS } from 'consts/tokens';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';

import { wstethBySteth, type ShareTotals } from '../../../../../utils';
import type { WrapRoute } from '../../../types';
import {
  l2ShareTotalsQuery,
  getL2UnavailableReason,
  l2StethEstimateTx,
  tokenConvertContextQuery,
  tokenConvertMaxAmount,
  tokenConvertSchema,
  type TokenConvertContext,
} from '../../shared';

import { submitL2Wrap } from './submit';

/**
 * L2: bridged stETH into wstETH. Bridged stETH wraps wstETH, so this is
 * its unwrap: it burns the caller's own stETH, no approval
 */
export const l2WrapRoute: WrapRoute<TokenConvertContext, ShareTotals> = {
  id: 'l2-wrap',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.wrapStart,
    finish: MATOMO_TX_EVENTS_TYPES.wrapFinish,
  },
  ui: { submitLabel: 'Wrap' },

  matches: ({ tokenIn }) =>
    isSupportedL2WrapChain(tokenIn.chainId) && tokenIn.token === TOKENS.steth,

  getUnavailableReason: getL2UnavailableReason,

  publicRateQuery: ({ wagmiConfig, tokenIn }) =>
    l2ShareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount) => ({
    amountOut: wstethBySteth(totals, amount),
    stethAmount: amount,
  }),

  // bridged stETH unwraps into wstETH
  walletContextQuery: (deps) =>
    tokenConvertContextQuery(deps, {
      gasLimit: WRAP_L2_GAS_LIMIT,
      estimateTx: l2StethEstimateTx(deps.tokenIn.chainId, 'unwrap'),
    }),
  getMaxAmount: tokenConvertMaxAmount,
  getInfo: (context) => ({ balanceOut: context.balanceOut }),
  getSchema: tokenConvertSchema,

  submit: submitL2Wrap,
};
