import type { Address } from 'viem';

import { TOKENS } from 'consts/tokens';
import { getReferralAddress } from 'utils/get-referral-address';

import {
  sendUnwrapWeth,
  unwrapWethStep,
  sendWrapEth,
  verifyQuote,
  wethFlowPartialResultGuard,
  wrapEthStep,
} from '../../../../../utils';
import type {
  WrapRouteSubmissionBase,
  WrapRouteSubmitResult,
  WrapRouteSubmitTools,
  WrapRouteValues,
} from '../../../types';
import { WRAP_STEP, wrapModalStages } from '../../shared';

type L1WrapEthData = {
  referralAddress: Address;
};

/** a failure after the WETH unwrap: see wethFlowPartialResultGuard */
export const submitL1WrapEth = async (
  values: WrapRouteValues,
  submission: WrapRouteSubmissionBase,
  tools: WrapRouteSubmitTools,
): Promise<WrapRouteSubmitResult> => {
  const { amount, tokenIn, referral } = values;
  const { core, wrap } = tools.lidoSDK;

  const result = await tools.txFlow<L1WrapEthData>({
    transaction: { label: 'Wrap', token: tokenIn.token, amount },

    prepare: async () => {
      await verifyQuote(submission);
      return {
        referralAddress: await getReferralAddress(referral, core.publicClient),
      };
    },
    callsFn: async ({ data }) => [
      tokenIn.token === TOKENS.weth && unwrapWethStep(tokenIn.chainId, amount),
      await wrapEthStep({
        wrap,
        amount,
        referralAddress: data.referralAddress,
        stepId: WRAP_STEP.convert,
      }),
    ],
    sendStep: (step, callback, { data }) =>
      step.stepId === WRAP_STEP.unwrap
        ? sendUnwrapWeth(core, amount, callback)
        : sendWrapEth({
            wrap,
            amount,
            referralAddress: data.referralAddress,
            callback,
          }),
    ...wrapModalStages<L1WrapEthData>(values, submission, tools),
  });

  return wethFlowPartialResultGuard(result, tokenIn.chainId);
};
