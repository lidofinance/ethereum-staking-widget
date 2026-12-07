import { isSupportedL2Chain } from 'consts/chains';
import { WRAP_GAS_LIMIT, WSTETH_APPROVE_GAS_LIMIT } from 'consts/tx';
import { TOKENS } from 'consts/tokens';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';

import {
  shareTotalsQuery,
  wstethBySteth,
  type ShareTotals,
} from '../../../../../utils';
import type { WrapRoute } from '../../../types';
import {
  tokenConvertContextQuery,
  tokenConvertMaxAmount,
  tokenConvertSchema,
  type TokenConvertContext,
} from '../../shared';

import { submitL1WrapSteth } from './submit';

/** L1: stETH into wstETH, approved first when the allowance falls short */
export const l1WrapStethRoute: WrapRoute<TokenConvertContext, ShareTotals> = {
  id: 'l1-wrap-steth',
  analytics: {
    start: MATOMO_TX_EVENTS_TYPES.wrapStart,
    finish: MATOMO_TX_EVENTS_TYPES.wrapFinish,
  },
  ui: { submitLabel: 'Wrap' },

  matches: ({ tokenIn }) =>
    !isSupportedL2Chain(tokenIn.chainId) && tokenIn.token === TOKENS.steth,

  // wstETH is stETH's shares, by the share math on the chain's totals
  publicRateQuery: ({ wagmiConfig, tokenIn }) =>
    shareTotalsQuery(wagmiConfig, tokenIn.chainId),
  quote: (totals, amount) => ({
    amountOut: wstethBySteth(totals, amount),
    stethAmount: amount,
  }),

  // the approval may be needed: counted in, as the upper bound
  walletContextQuery: (deps) =>
    tokenConvertContextQuery(deps, {
      gasLimit: WSTETH_APPROVE_GAS_LIMIT + WRAP_GAS_LIMIT,
    }),
  getMaxAmount: tokenConvertMaxAmount,
  getInfo: (context) => ({ balanceOut: context.balanceOut }),
  getSchema: tokenConvertSchema,

  submit: submitL1WrapSteth,
};
