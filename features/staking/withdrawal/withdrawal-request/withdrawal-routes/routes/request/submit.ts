import invariant from 'tiny-invariant';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { applyRoundUpTxParameter, withRoundUpGasLimit } from 'modules/web3';
import { confirmInModal } from 'shared/transaction-stage-modal';

import { getApprovalKind } from './approval';
import {
  bunkerModeConfirmation,
  requestModalStages,
} from './request-modal-stages';
import { splitIntoRequests } from './requests';
import { REQUEST_STEP } from './steps';

import type {
  WithdrawalRouteSubmission,
  WithdrawalRouteSubmitResult,
  WithdrawalRouteSubmitTools,
  WithdrawalRouteValues,
} from '../../types';
import type { RequestContext } from './types';

type RequestData = {
  // read here, not from the route context: a retry after a landed approval
  // must not approve again
  needsApprove: boolean;
  // an EOA short of allowance signs a permit that goes with the request
  isPermit: boolean;
};

// a permit signed now stays valid for a day
const permitDeadline = () =>
  applyRoundUpTxParameter(BigInt(Math.floor(Date.now() / 1000)) + 86_400n);

/** the request's gas limit when the SDK cannot estimate it */
const requestGasFallback = (isSteth: boolean, isPermit: boolean) =>
  isSteth
    ? isPermit
      ? config.WITHDRAWAL_QUEUE_REQUEST_STETH_PERMIT_GAS_LIMIT_DEFAULT
      : config.WITHDRAWAL_QUEUE_REQUEST_STETH_APPROVED_GAS_LIMIT_DEFAULT
    : isPermit
      ? config.WITHDRAWAL_QUEUE_REQUEST_WSTETH_PERMIT_GAS_LIMIT_DEFAULT
      : config.WITHDRAWAL_QUEUE_REQUEST_WSTETH_APPROVED_GAS_LIMIT_DEFAULT;

/**
 * stETH or wstETH into the queue, split into requests of at most the max.
 * The allowance: a permit with the request (EOA), a batched approval (AA),
 * or an approval of its own
 */
export const submitRequest = async (
  values: WithdrawalRouteValues,
  submission: WithdrawalRouteSubmission<RequestContext>,
  tools: WithdrawalRouteSubmitTools,
): Promise<WithdrawalRouteSubmitResult> => {
  const { amount, tokenIn } = values;
  const { context } = submission;
  const { withdraw } = tools.lidoSDK;
  const isSteth = tokenIn.token === TOKENS.steth;
  const token = isSteth ? 'stETH' : 'wstETH';
  const split = splitIntoRequests(amount, context);
  invariant(split.isValid, 'a validated amount splits into requests');
  const { requests } = split;

  if (
    context.isBunker &&
    !(await confirmInModal(tools, bunkerModeConfirmation(values)))
  ) {
    return { isSuccess: false };
  }

  const { isSuccess, isAborted } = await tools.txFlow<RequestData>({
    transaction: {
      label: 'Withdrawal request',
      token: tokenIn.token,
      amount,
    },

    prepare: async ({ isAA }) => {
      const allowance = await withdraw.approval.getAllowance({
        account: tools.account,
        token,
      });
      const needsApprove = allowance < amount;
      return {
        needsApprove,
        isPermit:
          needsApprove &&
          getApprovalKind(
            { isAA, canSignPermit: context.canSignPermit },
            // read now: a retry may follow the switch
            tools.getIsForceAllowance(),
          ) === 'permit',
      };
    },
    // AA wallets sign approve + request as one batch, EOAs one by one
    callsFn: async ({ data }) => [
      data.needsApprove &&
        !data.isPermit && {
          stepId: REQUEST_STEP.approve,
          ...(await withdraw.approval.approvePopulateTx({ amount, token })),
        },
      {
        stepId: REQUEST_STEP.request,
        ...(await withdraw.request.requestWithdrawalPopulateTx({
          requests,
          token,
          receiver: tools.account,
        })),
      },
    ],
    sendStep: (step, callback, { data }) => {
      if (step.stepId === REQUEST_STEP.approve) {
        return withdraw.approval.approve({ amount, token, callback });
      }
      const fallback =
        requestGasFallback(isSteth, data.isPermit) * BigInt(requests.length);
      const requestCallback = withRoundUpGasLimit(callback, fallback);
      return data.isPermit
        ? withdraw.request.requestWithdrawalWithPermit({
            requests,
            token,
            deadline: permitDeadline(),
            callback: requestCallback,
          })
        : withdraw.request.requestWithdrawal({
            requests,
            token,
            callback: requestCallback,
          });
    },
    ...requestModalStages<RequestData>(values, submission, tools),
  });

  // an aborted flow reports no stage: don't leave the bunker confirm spinning
  if (isAborted) tools.dispatchTransactionModal({ type: 'close' });
  return { isSuccess };
};
