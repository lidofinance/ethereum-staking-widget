import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { ErrorMessage } from 'utils/getErrorMessage';
import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import {
  AWAITING_BLOCK_CONFIRMATION,
  TxAmount,
  txFlowModalStages,
} from 'shared/transaction-stage-modal';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { ManageRequestsLink } from '../../../../withdrawal-claim';
import { RequestNftBanner } from './request-nft-banner';
import { REQUEST_STEP } from './steps';

import type {
  WithdrawalRouteSubmissionBase,
  WithdrawalRouteSubmitTools,
  WithdrawalRouteValues,
} from '../../types';

const amountLineOf = ({ amount, tokenIn }: WithdrawalRouteValues) => (
  <TxAmount symbol={getTokenSymbol(tokenIn.token)} amount={amount} />
);

/** bunker mode slows requests down: the user confirms before the request */
export const bunkerModeConfirmation = (values: WithdrawalRouteValues) => ({
  title: 'Attention!',
  description:
    'Lido protocol is in “Bunker mode”, the withdrawal requests are slowed down, still request withdrawal?',
  confirmLabel: 'Request withdrawal',
  confirmed: {
    title: 'Preparing withdrawal request',
    subTitle: amountLineOf(values),
  },
});

/**
 * What the modal shows through a request: an EOA sees the approval (or
 * signs a permit) and the request, an AA batch only the request
 */
export const requestModalStages = <TData,>(
  { amount, tokenIn }: WithdrawalRouteValues,
  { retry }: WithdrawalRouteSubmissionBase,
  {
    dispatchTransactionModal,
    switchToAllowanceFlow,
  }: WithdrawalRouteSubmitTools,
) => {
  const symbol = getTokenSymbol(tokenIn.token);
  const amountLine = amountLineOf({ amount, tokenIn });
  const close = () => dispatchTransactionModal({ type: 'close' });

  return txFlowModalStages<TData>({
    dispatch: dispatchTransactionModal,
    chainId: tokenIn.chainId,
    retry,
    analytics: {
      steps: {
        [REQUEST_STEP.approve]: {
          start: MATOMO_TX_EVENTS_TYPES.withdrawalRequestApprovalStart,
          finish: MATOMO_TX_EVENTS_TYPES.withdrawalRequestApprovalFinish,
        },
      },
    },
    steps: {
      [REQUEST_STEP.approve]: {
        sign: {
          title: `Approve ${symbol}`,
          subTitle: amountLine,
          description: 'Approve token spending in your wallet',
        },
        pending: {
          title: 'Approval in progress',
          subTitle: amountLine,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
      [REQUEST_STEP.request]: {
        sign: {
          title: 'Confirm withdrawal request',
          subTitle: amountLine,
          description: 'Confirm the request in your wallet',
        },
        pending: {
          title: 'Sending withdrawal request',
          subTitle: amountLine,
          description: AWAITING_BLOCK_CONFIRMATION,
        },
      },
    },
    permit: {
      sign: {
        title: `Approve ${symbol}`,
        subTitle: amountLine,
        description: 'Sign the permit in your wallet. It costs no gas.',
      },
      // a permit some wallets cannot sign: approve with a transaction instead
      failureExtra: (
        <Body as="span" color="secondary">
          Problem with signing the permit?{' '}
          <TextLink
            onClick={() => {
              switchToAllowanceFlow();
              retry();
            }}
            dataTestId={{ root: 'approveWithTxBtn' }}
          >
            Approve with a transaction
          </TextLink>{' '}
          instead.
        </Body>
      ),
    },
    success: ({ txHash }) => ({
      title: 'Withdrawal request submitted',
      subTitle: amountLine,
      description: 'Claim your ETH once the request is ready',
      bottomCTA: <ManageRequestsLink onClick={close} />,
      extra: (
        // without the hash (an AA batch's call id) the example shows
        <RequestNftBanner chainId={tokenIn.chainId} txHash={txHash} />
      ),
    }),
    multisig: {
      title: 'Withdrawal request proposed',
      subTitle: amountLine,
      description: 'Confirm the transaction in your multisig wallet',
    },
    failure: {
      title: 'Withdrawal request failed',
      subTitle: amountLine,
      description: 'The request was not submitted',
    },
    rejected: { title: 'Withdrawal request rejected' },
    interruptions: [
      {
        stepId: REQUEST_STEP.approve,
        message: ErrorMessage.WITHDRAWAL_REQUEST_INTERRUPTED,
      },
    ],
  });
};
