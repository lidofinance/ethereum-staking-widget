import type { ReactNode } from 'react';

export type TransactionStage = 'loading' | 'success' | 'error';

/** what the modal shows: a stage, or `prompt` (an async modal awaiting an answer) */
export type TransactionModalType = TransactionStage | 'prompt';

/** what a view shows, top to bottom (lido-app-ui TxStatus, then `extra`) */
export type TransactionModalContent = {
  title?: ReactNode;
  /** the line under the title, e.g. the amount: <TokenAmount /> */
  subTitle?: ReactNode;
  description?: ReactNode;
  /** the closing action, e.g. <TransactionLink /> or <TryAgainButton /> */
  bottomCTA?: ReactNode;
  /** below it all, e.g. a banner or a prompt's answer buttons */
  extra?: ReactNode;
};

export type TransactionModalAction =
  { type: 'close' } | ({ type: TransactionStage } & TransactionModalContent);

export type AsyncModalArgs<TResult> = Omit<TransactionModalContent, 'extra'> & {
  /** renders the answer controls; `resolve` settles the dispatchAsyncModal promise */
  extraButton: (resolve: (result: TResult) => void) => ReactNode;
};

/** what a pending stage says while its tx waits for a block */
export const AWAITING_BLOCK_CONFIRMATION = 'Awaiting block confirmation.';

export type TransactionStageModalContextValue = {
  isOpen: boolean;
  /** the last shown, kept after close; null before the first dispatch */
  type: TransactionModalType | null;
  /** shows a stage (or closes); replaces whatever the modal shows */
  dispatchTransactionModal: (action: TransactionModalAction) => void;
  /**
   * Asks the user: resolves with what `extraButton` passes to `resolve`,
   * or `null` when the modal is closed or replaced first. Never rejects.
   */
  dispatchAsyncModal: <TResult>(
    args: AsyncModalArgs<TResult>,
  ) => Promise<TResult | null>;
  /** shows the run's last stage again after a close; not a question: closing answered it */
  reopenTransactionModal: () => void;
  /**
   * A tx run begins: the last run's closed stage is gone, and only this
   * run's stages can be reopened. Returns its end
   */
  startTransactionRun: () => () => void;
};

/** what flows dispatch with: the modal's state stays the provider's */
export type ModalDispatchers = Pick<
  TransactionStageModalContextValue,
  'dispatchTransactionModal' | 'dispatchAsyncModal' | 'startTransactionRun'
>;
