import { encodeFunctionData, type Address } from 'viem';
import { StethAbi } from '@lidofinance/lido-ethereum-sdk/stake';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { withRoundUpGasLimit } from 'modules/web3';
import { getReferralAddress } from 'utils/get-referral-address';

import {
  getTokenAddressOrThrow,
  readTokenBalance,
  sendUnwrapWeth,
  unwrapWethStep,
  wethFlowPartialResultGuard,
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

type StakeData = StakeFlowBannerData & {
  referralAddress: Address;
};

/**
 * L1 stake: Lido submit() with the referral, after a WETH unwrap for WETH.
 * See wethFlowPartialResultGuard for how it ends.
 */
export const submitStake = async (
  values: StakeRouteValues,
  submission: StakeRouteSubmissionBase,
  tools: StakeRouteSubmitTools,
): Promise<StakeRouteSubmitResult> => {
  const { amount, tokenIn, tokenOut, referral } = values;
  const { core, stake } = tools.lidoSDK;

  const result = await tools.txFlow<StakeData>({
    transaction: { label: 'Stake', token: tokenIn.token, amount },

    prepare: async () => {
      const [referralAddress, stethBefore] = await Promise.all([
        getReferralAddress(referral, core.publicClient),
        // only for the success banner: a failed read must not stop the stake
        readTokenBalance(tools.wagmiConfig, tokenOut, tools.account).catch(
          () => undefined,
        ),
      ]);
      return { referralAddress, stethBefore };
    },
    // encoded without a gas estimate: for WETH the ETH only exists once
    // the unwrap landed
    callsFn: async ({ data }) => [
      tokenIn.token === TOKENS.weth && unwrapWethStep(tokenIn.chainId, amount),
      {
        stepId: STAKE_STEP.stake,
        to: getTokenAddressOrThrow(tokenIn.chainId, TOKENS.steth),
        data: encodeFunctionData({
          abi: StethAbi,
          functionName: 'submit',
          args: [data.referralAddress],
        }),
        value: amount,
      },
    ],
    sendStep: (step, callback, { data }) =>
      step.stepId === STAKE_STEP.unwrap
        ? sendUnwrapWeth(core, amount, callback)
        : stake.stakeEth({
            value: amount,
            referralAddress: data.referralAddress,
            callback: withRoundUpGasLimit(
              callback,
              config.STAKE_GASLIMIT_FALLBACK,
            ),
          }),
    ...stakeModalStages<StakeData>(values, submission, tools),
  });

  return wethFlowPartialResultGuard(result, tokenIn.chainId);
};
