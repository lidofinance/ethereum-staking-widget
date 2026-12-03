import { ErrorMessage } from 'utils/getErrorMessage';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';

import {
  AWAITING_BLOCK_CONFIRMATION,
  TxAmount,
  formatTokenAmount,
  tokenSymbol,
  txFlowModalStages,
} from '../../../../utils';
import { getWrapTokenOut, isUnwrap } from '../../tokens';
import type {
  WrapRouteSubmissionBase,
  WrapRouteSubmitTools,
  WrapRouteValues,
} from '../../types';

import { WRAP_STEP } from './steps';

/**
 * An EOA sees each step (WETH unwrap or approval, then the conversion), an
 * AA batch only the conversion
 */
export const wrapModalStages = <TData,>(
  values: WrapRouteValues,
  { quote, retry }: WrapRouteSubmissionBase,
  { dispatchTransactionModal }: WrapRouteSubmitTools,
) => {
  const { amount, tokenIn } = values;
  const isUnwrapping = isUnwrap(tokenIn);
  const action = isUnwrapping ? 'unwrap' : 'wrap';
  const actionTitle = isUnwrapping ? 'Unwrapping' : 'Wrapping';
  const actionLabel = isUnwrapping ? 'Unwrap' : 'Wrap';
  const symbolIn = tokenSymbol(tokenIn.token);
  const symbolOut = tokenSymbol(getWrapTokenOut(tokenIn).token);
  const amountIn = <TxAmount symbol={symbolIn} amount={amount} />;
  const amountOut = <TxAmount symbol={symbolOut} amount={quote.amountOut} />;
  const amountOutText = formatTokenAmount(symbolOut, quote.amountOut);

  return txFlowModalStages<TData>({
    dispatch: dispatchTransactionModal,
    chainId: tokenIn.chainId,
    retry,
    analytics: {
      steps: {
        [WRAP_STEP.approve]: {
          start: MATOMO_TX_EVENTS_TYPES.wrapApprovalStart,
          finish: MATOMO_TX_EVENTS_TYPES.wrapApprovalFinish,
        },
      },
    },
    // a flow uses the ones it has
    steps: {
      [WRAP_STEP.unwrap]: {
        sign: {
          title: 'Confirm WETH unwrap',
          subTitle: amountIn,
          description: 'Unwrap it to wrap it. Confirm in your wallet.',
        },
        pending: {
          title: 'WETH unwrap in progress',
          subTitle: amountIn,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
      [WRAP_STEP.approve]: {
        sign: {
          title: `Approve ${symbolIn}`,
          subTitle: amountIn,
          description: `Approve it for the ${action}. Confirm in your wallet.`,
        },
        pending: {
          title: `Approving ${symbolIn}`,
          subTitle: amountIn,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
      [WRAP_STEP.convert]: {
        sign: {
          title: `Confirm ${action}`,
          subTitle: amountIn,
          description: `You will receive ${amountOutText}. Confirm in your wallet.`,
        },
        pending: {
          title: `${actionTitle} in progress`,
          subTitle: amountIn,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
    },
    success: {
      title: `${actionTitle} complete`,
      subTitle: amountOut,
      description: `${actionTitle} completed successfully.`,
    },
    addToken: { ...getWrapTokenOut(tokenIn), tracks: 'your balance' },
    multisig: {
      title: `${actionLabel} proposed`,
      subTitle: amountIn,
      description: 'Confirm the transaction in your multisig wallet.',
    },
    failure: { title: `${actionTitle} transaction failed` },
    // only the steps a flow has can have landed
    interruptions: [
      {
        stepId: WRAP_STEP.unwrap,
        message: ErrorMessage.STAKE_WETH_INTERRUPTED,
      },
      {
        stepId: WRAP_STEP.approve,
        message: isUnwrapping
          ? ErrorMessage.UNWRAP_INTERRUPTED
          : ErrorMessage.WRAP_INTERRUPTED,
      },
    ],
  });
};
