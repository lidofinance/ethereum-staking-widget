import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import invariant from 'tiny-invariant';
import {
  Modal,
  Stack,
  TxStatus,
  type TxStatusVariant,
} from '@lidofinance/lido-app-ui';

import { createPromptSlot } from './prompt-slot';
import {
  initialTransactionModalState,
  transactionModalReducer,
} from './reducer';

import type {
  AsyncModalArgs,
  TransactionModalAction,
  TransactionModalType,
  TransactionStageModalContextValue,
} from './types';

// the glyph of each view: a failure, like a question, is an exclamation
const STATUS_GLYPH: Record<TransactionModalType, TxStatusVariant> = {
  loading: 'loading',
  success: 'success',
  error: 'warning',
  prompt: 'warning',
};

const TransactionStageModalContext =
  createContext<TransactionStageModalContextValue | null>(null);
TransactionStageModalContext.displayName = 'TransactionStageModalContext';

export const useTransactionStageModal = () => {
  const value = useContext(TransactionStageModalContext);
  invariant(
    value,
    'useTransactionStageModal was used outside a TransactionStageModalProvider',
  );
  return value;
};

/**
 * The tx stages modal of one form: mount it inside the form, not app-wide,
 * so it lives and dies with it. Stages are plain data
 * (`dispatchTransactionModal`); a question is a promise (`dispatchAsyncModal`).
 */
export const TransactionStageModalProvider: FC<PropsWithChildren> = ({
  children,
}) => {
  const [{ open, view }, dispatch] = useReducer(
    transactionModalReducer,
    initialTransactionModalState,
  );
  const [promptSlot] = useState(createPromptSlot);

  // a question left open with its form still gets an answer: null
  useEffect(() => () => promptSlot.dismiss(), [promptSlot]);

  const dispatchTransactionModal = useCallback(
    (action: TransactionModalAction) => {
      promptSlot.dismiss();
      dispatch(action);
    },
    [promptSlot],
  );

  const dispatchAsyncModal = useCallback(
    <TResult,>({ extraButton, ...content }: AsyncModalArgs<TResult>) => {
      const { promise, settle } = promptSlot.open<TResult>();
      dispatch({ type: 'prompt', ...content, extra: extraButton(settle) });
      return promise;
    },
    [promptSlot],
  );

  const reopenTransactionModal = useCallback(
    () => dispatch({ type: 'reopen' }),
    [],
  );
  const startTransactionRun = useCallback(() => {
    dispatch({ type: 'runStart' });
    let isEnded = false;
    return () => {
      if (isEnded) return;
      isEnded = true;
      dispatch({ type: 'runEnd' });
    };
  }, []);

  const titleId = useId();
  const type = view?.type ?? null;
  const value = useMemo(
    () => ({
      isOpen: open,
      type,
      dispatchTransactionModal,
      dispatchAsyncModal,
      reopenTransactionModal,
      startTransactionRun,
    }),
    [
      open,
      type,
      dispatchTransactionModal,
      dispatchAsyncModal,
      reopenTransactionModal,
      startTransactionRun,
    ],
  );

  return (
    <TransactionStageModalContext.Provider value={value}>
      {children}
      {view && (
        <Modal
          dismissible
          withOverlay
          open={open}
          aria-labelledby={titleId}
          onClose={() => dispatchTransactionModal({ type: 'close' })}
          data-stage={view.type}
          dataTestId={{ root: 'txModal', closeButton: 'txModalCloseBtn' }}
        >
          <Stack gap={24}>
            <TxStatus
              role="status"
              status={STATUS_GLYPH[view.type]}
              title={<span id={titleId}>{view.title}</span>}
              amount={view.subTitle}
              message={view.description}
              footer={view.bottomCTA}
              dataTestId={{
                root: 'txStage',
                title: 'title',
                amount: 'amount',
                message: 'description',
                footer: 'footer',
              }}
            />
            {view.extra}
          </Stack>
        </Modal>
      )}
    </TransactionStageModalContext.Provider>
  );
};
