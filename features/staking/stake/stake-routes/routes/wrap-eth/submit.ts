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
} from '../../../../utils';
import type {
  StakeRouteSubmissionBase,
  StakeRouteSubmitResult,
  StakeRouteSubmitTools,
  StakeRouteValues,
} from '../../types';
import {
  STAKE_STEP,
  stakeModalStages,
  type StakeFlowBannerData,
} from '../shared';

// no stETH minted: no balance to read before
type WrapEthData = StakeFlowBannerData & {
  referralAddress: Address;
};

/**
 * L1 ETH to wstETH through the referral staker, after a WETH unwrap for
 * WETH. The quote is checked first: wstETH per ETH moves with the share
 * rate. See wethFlowPartialResultGuard for how it ends.
 */
export const submitWrapEth = async (
  values: StakeRouteValues,
  submission: StakeRouteSubmissionBase,
  tools: StakeRouteSubmitTools,
): Promise<StakeRouteSubmitResult> => {
  const { amount, tokenIn, referral } = values;
  const { core, wrap } = tools.lidoSDK;

  const result = await tools.txFlow<WrapEthData>({
    transaction: { label: 'Stake', token: tokenIn.token, amount },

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
        stepId: STAKE_STEP.stake,
      }),
    ],
    sendStep: (step, callback, { data }) =>
      step.stepId === STAKE_STEP.unwrap
        ? sendUnwrapWeth(core, amount, callback)
        : sendWrapEth({
            wrap,
            amount,
            referralAddress: data.referralAddress,
            callback,
          }),
    ...stakeModalStages<WrapEthData>(values, submission, tools),
  });

  return wethFlowPartialResultGuard(result, tokenIn.chainId);
};
