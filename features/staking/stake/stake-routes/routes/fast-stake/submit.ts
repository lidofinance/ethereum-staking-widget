import type { Address } from 'viem';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import {
  LIDO_L2_FAST_STAKE_ETH_GAS_LIMIT_FALLBACK,
  LIDO_L2_FAST_STAKE_WETH_GAS_LIMIT_FALLBACK,
} from 'modules/l2-staking';
import { withRoundUpGasLimit } from 'modules/web3';
import { getReferralAddress } from 'utils/get-referral-address';

import { getClient, verifyQuote } from '../../../../utils';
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
type FastStakeData = StakeFlowBannerData & {
  referralAddress: Address;
  // read here, not from the route context: a retry after a landed approval
  // must not approve again
  needsApprove: boolean;
};

/**
 * L2 fast stake: ETH or WETH (approved first) into wstETH from the pool,
 * signed with the fresh quote as the minimum received.
 */
export const submitFastStake = async (
  values: StakeRouteValues,
  submission: StakeRouteSubmissionBase,
  tools: StakeRouteSubmitTools,
): Promise<StakeRouteSubmitResult> => {
  const { amount, tokenIn, referral } = values;
  const { l2Stake } = tools.lidoSDKL2;
  const isWeth = tokenIn.token === TOKENS.weth;
  const token = isWeth ? 'WETH' : 'ETH';

  // re-read right before the wallet (the pool rate moves): a worse quote
  // stops the stake, the fresh one is the signed floor
  const minReceiveAmount = async () =>
    (await verifyQuote(submission)).amountOut;

  const result = await tools.txFlow<FastStakeData>({
    transaction: { label: 'Stake', token: tokenIn.token, amount },

    prepare: async () => ({
      // ENS referrals resolve on the app's L1: the SDK here is on the L2
      referralAddress: await getReferralAddress(
        referral,
        getClient(tools.wagmiConfig, config.defaultChain),
      ),
      needsApprove:
        isWeth &&
        (await l2Stake.getWethAllowanceForFastStake(tools.account)) < amount,
    }),
    // AA wallets sign approve + stake as one batch, built with the floor;
    // EOAs one by one, the floor read right before the stake
    callsFn: async ({ isAA, data }) => [
      data.needsApprove && {
        stepId: STAKE_STEP.approve,
        ...(await l2Stake.approveWethForFastStakePopulateTx({ amount })),
      },
      {
        stepId: STAKE_STEP.stake,
        ...(await l2Stake.fastStakeEthPopulateTx({
          amount,
          token,
          referral: data.referralAddress,
          // EOAs send the stake through sendStep, with its own floor
          minReceiveAmount: isAA ? await minReceiveAmount() : 0n,
        })),
      },
    ],
    sendStep: async (step, callback, { data }) =>
      step.stepId === STAKE_STEP.approve
        ? l2Stake.approveWethForFastStake({ amount, callback })
        : l2Stake.fastStakeEth({
            amount,
            token,
            referral: data.referralAddress,
            minReceiveAmount: await minReceiveAmount(),
            callback: withRoundUpGasLimit(
              callback,
              isWeth
                ? LIDO_L2_FAST_STAKE_WETH_GAS_LIMIT_FALLBACK
                : LIDO_L2_FAST_STAKE_ETH_GAS_LIMIT_FALLBACK,
            ),
          }),
    ...stakeModalStages<FastStakeData>(values, submission, tools),
  });

  return { isSuccess: result.isSuccess };
};
