import { ErrorMessage } from 'utils/getErrorMessage';
import {
  AWAITING_BLOCK_CONFIRMATION,
  TxAmount,
  txFlowModalStages,
} from 'shared/transaction-stage-modal';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { AfterStakeBannerRouter } from '../../../../banners';
import { STAKE_STEP } from './steps';

import type {
  StakeRouteSubmissionBase,
  StakeRouteSubmitTools,
  StakeRouteValues,
} from '../../types';

type StakeModalStagesOptions<TData> = {
  /** stETH and wstETH (as stETH) before the stake, from the flow's data */
  holdingsBefore?: (data: TData) => bigint | undefined;
};

/**
 * What the modal shows through a stake: an EOA sees each step (the WETH
 * unwrap or approve, then the stake), an AA batch only the stake
 */
export const stakeModalStages = <TData,>(
  { amount, tokenIn, tokenOut }: StakeRouteValues,
  { quote, retry }: StakeRouteSubmissionBase,
  { dispatchTransactionModal }: StakeRouteSubmitTools,
  { holdingsBefore }: StakeModalStagesOptions<TData> = {},
) => {
  const symbolIn = getTokenSymbol(tokenIn.token);
  const symbolOut = getTokenSymbol(tokenOut.token);
  const amountIn = <TxAmount symbol={symbolIn} amount={amount} />;
  const amountOut = <TxAmount symbol={symbolOut} amount={quote.amountOut} />;

  return txFlowModalStages<TData>({
    dispatch: dispatchTransactionModal,
    chainId: tokenIn.chainId,
    retry,
    // a flow uses the ones it has
    steps: {
      [STAKE_STEP.unwrap]: {
        sign: {
          title: 'Confirm WETH unwrap',
          subTitle: amountIn,
          description: 'Unwrap it to stake it. Confirm in your wallet.',
        },
        pending: {
          title: 'WETH unwrap in progress',
          subTitle: amountIn,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
      [STAKE_STEP.approve]: {
        sign: {
          title: `Approve ${symbolIn}`,
          subTitle: amountIn,
          description: 'Approve token spending in your wallet',
        },
        pending: {
          title: 'Approval in progress',
          subTitle: amountIn,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
      [STAKE_STEP.stake]: {
        sign: {
          title: 'Confirm staking',
          subTitle: amountIn,
          description: 'Proceed in your wallet',
        },
        pending: {
          title: 'Staking in progress',
          subTitle: amountIn,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
    },
    success: ({ data }) => ({
      title: 'Stake complete',
      subTitle: amountOut,
      description: 'Staking completed successfully',
      extra: (
        <AfterStakeBannerRouter
          stakedAmount={amount}
          holdingsBefore={
            data === undefined ? undefined : holdingsBefore?.(data)
          }
        />
      ),
    }),
    addToken: { ...tokenOut, tracks: 'your deposit' },
    multisig: {
      title: 'Stake proposed',
      subTitle: amountIn,
      description: 'Confirm the transaction in your multisig wallet',
    },
    failure: { title: 'Staking transaction failed', subTitle: amountIn },
    rejected: { title: 'Staking request rejected' },
    // only the steps a flow has can have landed
    interruptions: [
      {
        stepId: STAKE_STEP.unwrap,
        message: ErrorMessage.STAKE_WETH_INTERRUPTED,
      },
      {
        stepId: STAKE_STEP.approve,
        message: ErrorMessage.STAKE_WETH_L2_INTERRUPTED,
      },
    ],
  });
};
