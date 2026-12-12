import invariant from 'tiny-invariant';
import { Stack } from '@lidofinance/lido-app-ui';

import {
  TxSettledError,
  detectTxFlowInterruption,
  type StageCallbacks,
  type TxFlowContext,
} from 'modules/web3';
import {
  ErrorMessage,
  getErrorMessage,
  isRetryableTxError,
} from 'utils/getErrorMessage';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { generalErrorTexts } from 'shared/error-texts';

import {
  AddTokenBanner,
  TransactionLink,
  TryAgainButton,
  type AddTokenBannerProps,
  type TransactionLinkProps,
} from './primitives';

import type { ReactNode } from 'react';
import type { Hash } from 'viem';
import type { MATOMO_EVENT_TYPE } from 'consts/matomo';
import type {
  TransactionModalContent,
  TransactionStageModalContextValue,
} from './types';

/** what the modal says for one step of a flow */
export type TxStepModalTexts = {
  /** waiting for the user to sign */
  sign: TransactionModalContent;
  /** sent, on its way to a block; the tx link goes under it */
  pending: TransactionModalContent;
};

/** a step's Matomo events: its signature asked, and landed */
export type TxStepEvents = {
  start: MATOMO_EVENT_TYPE;
  finish: MATOMO_EVENT_TYPE;
};

/**
 * The tx that landed the last step (no hash for an AA batch's call id), and
 * what the flow's `prepare` read
 */
type LandedTx<TData> = { txHash?: Hash; data?: TData };

export type TxFlowModalStagesArgs<TData> = {
  dispatch: TransactionStageModalContextValue['dispatchTransactionModal'];
  /** the chain the flow sends on: where the tx links point */
  chainId: number;
  /**
   * By step id. An EOA signs every step, so each shows its own sign and
   * pending stages; an AA batch is one signature, shown as its last step
   */
  steps: Record<string, TxStepModalTexts>;
  /**
   * A gasless signature (ERC-2612 permit) that goes with the last step:
   * what the modal says while the user signs it, and what a failure while
   * signing adds (e.g. a way around permits)
   */
  permit?: { sign: TransactionModalContent; failureExtra?: ReactNode };
  /**
   * the last step landed: the content, or one built from the landed tx
   * (e.g. to read what it minted). Its `bottomCTA` replaces the tx link
   */
  success:
    | TransactionModalContent
    | ((landed: LandedTx<TData>) => TransactionModalContent);
  /** offered on success, above the tx link: the token the flow gave */
  addToken?: AddTokenBannerProps;
  /** the last step was proposed to a multisig: no receipt follows */
  multisig: TransactionModalContent;
  /**
   * a failure: its description is the error's message, or `description`
   * when the message says nothing the user can act on
   */
  failure: Pick<TransactionModalContent, 'title' | 'subTitle' | 'description'>;
  /** the user declined the signature */
  rejected: Pick<TransactionModalContent, 'title'>;
  /**
   * earlier steps that change what a failure means once they landed (the
   * WETH got unwrapped, the stake was not sent), the most advanced first
   */
  interruptions?: readonly { stepId: string; message: string }[];
  /** offered as Try again when the failure can be retried */
  retry?: () => void;
  /**
   * Matomo events, with the flow's chain: per step by id (a separate
   * approval; an AA batch is one signature, reported as its last step), and
   * a click on the success stage's tx link
   */
  analytics?: {
    steps?: Record<string, TxStepEvents>;
    txLink?: MATOMO_EVENT_TYPE;
  };
};

const failureDescription = (error: unknown, generic: ReactNode) => {
  const message = getErrorMessage(error);
  // says nothing the user can act on
  return message === ErrorMessage.SOMETHING_WRONG ? generic : message;
};

const isLastStep = ({ stepId, calls }: TxFlowContext<unknown>) =>
  !!stepId && stepId === calls.at(-1)?.stepId;

/**
 * The stage callbacks of a stepwise txFlow, as modal stages: spread them
 * into the flow. The flow's context says which step reports and whether it
 * is an AA batch, so the texts are all a flow declares.
 */
export const txFlowModalStages = <TData,>({
  dispatch,
  chainId,
  steps,
  success,
  addToken,
  multisig,
  failure,
  rejected,
  permit,
  interruptions = [],
  retry,
  analytics,
}: TxFlowModalStagesArgs<TData>): StageCallbacks<TData> => {
  const textsOf = ({ stepId }: TxFlowContext<unknown>) => {
    const texts = stepId ? steps[stepId] : undefined;
    invariant(texts, `no modal texts for the step "${stepId}"`);
    return texts;
  };
  const track = (event: MATOMO_EVENT_TYPE | undefined) => {
    if (event) trackMatomoEvent(event, { chainId });
  };
  const stepEventsOf = ({ stepId }: TxFlowContext<unknown>) =>
    stepId ? analytics?.steps?.[stepId] : undefined;

  // the last sent tx: an AA batch reports a call id, its hash only at DONE
  let sent: TransactionLinkProps | undefined;
  let sentTxHash: Hash | undefined;
  // from a permit's signature request to the transaction's own: a bad
  // permit fails the gas estimate in between, still a permit problem
  let isSigningPermit = false;

  // `description` replaces the success one, e.g. when a read after it failed
  const showSuccess = (
    data: TData | undefined,
    txHash?: Hash,
    description?: ReactNode,
  ) => {
    const tx = txHash ? { txId: txHash, chainId, isAA: false } : sent;
    const content =
      typeof success === 'function'
        ? success({ txHash: txHash ?? sentTxHash, data })
        : success;
    const link =
      content.bottomCTA ??
      (tx && (
        <TransactionLink {...tx} onClick={() => track(analytics?.txLink)} />
      ));
    dispatch({
      type: 'success',
      ...content,
      ...(description !== undefined && { description }),
      bottomCTA: addToken ? (
        <Stack gap={32} align="center" style={{ width: '100%' }}>
          <AddTokenBanner {...addToken} />
          {link}
        </Stack>
      ) : (
        link
      ),
    });
  };

  return {
    onPermit: () => {
      isSigningPermit = true;
      if (permit) dispatch({ type: 'loading', ...permit.sign });
    },

    onSign: ({ ctx }) => {
      isSigningPermit = false;
      track(stepEventsOf(ctx)?.start);
      dispatch({ type: 'loading', ...textsOf(ctx).sign });
    },

    onReceipt: ({ txHashOrCallId, isAA, ctx }) => {
      sent = txHashOrCallId && { txId: txHashOrCallId, chainId, isAA };
      sentTxHash = isAA ? undefined : txHashOrCallId;
      dispatch({
        type: 'loading',
        ...textsOf(ctx).pending,
        bottomCTA: sent && <TransactionLink {...sent} />,
      });
    },

    // an earlier step of an EOA: the next step's sign stage follows
    onSuccess: ({ txHash, ctx }) => {
      track(stepEventsOf(ctx)?.finish);
      if (isLastStep(ctx)) showSuccess(ctx.data, txHash);
    },

    onMultisigDone: ({ ctx }) => {
      if (isLastStep(ctx)) dispatch({ type: 'success', ...multisig });
    },

    onFailure: ({ error, ctx }) => {
      // the last step landed, a read after it failed: still a success
      if (error instanceof TxSettledError && isLastStep(ctx)) {
        showSuccess(ctx.data, error.txHash, getErrorMessage(error));
        return;
      }
      const lastStepId = ctx.calls.at(-1)?.stepId;
      const reported = lastStepId
        ? detectTxFlowInterruption(error, ctx, lastStepId, interruptions)
        : error;
      const isRejected = getErrorMessage(reported) === ErrorMessage.DENIED_SIG;
      dispatch({
        type: 'error',
        ...(isRejected
          ? {
              title: rejected.title,
              description: generalErrorTexts.modal.txRejected(),
            }
          : {
              title: failure.title,
              subTitle: failure.subTitle,
              description: failureDescription(
                reported,
                failure.description ?? generalErrorTexts.modal.txFailed(),
              ),
            }),
        bottomCTA: retry && isRetryableTxError(reported) && (
          <TryAgainButton onClick={retry} />
        ),
        extra: isSigningPermit ? permit?.failureExtra : undefined,
      });
      isSigningPermit = false;
    },
  };
};
