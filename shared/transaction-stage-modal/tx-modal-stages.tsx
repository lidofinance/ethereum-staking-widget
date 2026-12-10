import { useEffect, useMemo } from 'react';

import { config } from 'config';
import { TxStaleError, useDappStatus } from 'modules/web3';
import { getErrorMessage, isRetryableTxError, isSettledTxError } from 'utils';

import { TransactionLink, TryAgainButton, TxAmount } from './primitives';
import { useTransactionStageModal } from './transaction-stage-modal';
import {
  AWAITING_BLOCK_CONFIRMATION,
  type TransactionModalAction,
} from './types';

import type { ReactNode } from 'react';
import type { Hash } from 'viem';

/**
 * Retry callback a failed stage offers. Form retries resolve with the
 * operation's success flag; disabled or invalid forms resolve false.
 */
export type TxRetryHandler = () => void | boolean | Promise<void | boolean>;

type TxAmountArgs = {
  amount: bigint;
  /** a display symbol, e.g. wstETH */
  symbol: string;
  /** the token's, when not 18 */
  decimals?: number;
};

type SentTx = {
  /** tx hash, or the call id of an AA batch */
  txHash?: Hash;
  isAA?: boolean;
};

type SignArgs = TxAmountArgs & { title: ReactNode };
type PendingArgs = SignArgs & SentTx;
type SuccessArgs = Partial<TxAmountArgs> &
  SentTx & { title: ReactNode; description?: ReactNode };

/** what a flow's stages are built from: the form's modal and its chain */
export type TxStageKit = {
  /** where the tx links point */
  chainId: number;
  /** any stage, as modal content */
  show: (action: TransactionModalAction) => void;
  /** waiting for the wallet */
  sign: (args: SignArgs) => void;
  /** sent, waiting for a block */
  pending: (args: PendingArgs) => void;
  success: (args: SuccessArgs) => void;
  /** the stages every flow has */
  general: {
    failed: (error: unknown, onRetry?: TxRetryHandler) => void;
    successMultisig: () => void;
  };
};

const createTxStageKit = (
  show: TxStageKit['show'],
  chainId: number,
): TxStageKit => {
  const amountOf = ({ amount, symbol, decimals }: Partial<TxAmountArgs>) =>
    amount !== undefined &&
    symbol && <TxAmount amount={amount} symbol={symbol} decimals={decimals} />;
  const linkOf = ({ txHash, isAA = false }: SentTx) =>
    txHash && <TransactionLink txId={txHash} chainId={chainId} isAA={isAA} />;

  return {
    chainId,
    show,
    sign: ({ title, ...amount }) =>
      show({
        type: 'loading',
        title,
        subTitle: amountOf(amount),
        description: 'Proceed in your wallet',
      }),
    pending: ({ title, amount, symbol, decimals, ...tx }) =>
      show({
        type: 'loading',
        title,
        subTitle: amountOf({ amount, symbol, decimals }),
        description: AWAITING_BLOCK_CONFIRMATION,
        bottomCTA: linkOf(tx),
      }),
    success: ({ title, description, amount, symbol, decimals, ...tx }) =>
      show({
        type: 'success',
        title,
        subTitle: amountOf({ amount, symbol, decimals }),
        description,
        bottomCTA: linkOf(tx),
      }),
    general: {
      failed: (error, onRetry) => {
        // a flow superseded before it reached the wallet: nothing to report
        if (error instanceof TxStaleError) return;
        // the tx landed, only a read after it failed
        const isSettled = isSettledTxError(error);
        show({
          type: isSettled ? 'success' : 'error',
          title: isSettled ? 'Transaction completed' : 'Transaction failed',
          description: getErrorMessage(error),
          bottomCTA: onRetry && isRetryableTxError(error) && (
            <TryAgainButton onClick={() => void onRetry()} />
          ),
        });
      },
      successMultisig: () =>
        show({
          type: 'success',
          title: 'Transaction proposed',
          description: 'Confirm the transaction in your multisig wallet',
        }),
    },
  };
};

/**
 * A flow's named stages on the form's stage modal: `getStages` builds them
 * from the kit. The modal closes when the wallet leaves the dapp.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
export const useTxModalStages = <S extends Record<string, Function>>(
  getStages: (stage: TxStageKit) => S,
) => {
  const { dispatchTransactionModal } = useTransactionStageModal();
  const { isDappActive, walletChainId } = useDappStatus();
  const chainId = walletChainId ?? config.defaultChain;

  useEffect(() => {
    if (!isDappActive) dispatchTransactionModal({ type: 'close' });
  }, [isDappActive, dispatchTransactionModal]);

  const txModalStages = useMemo(
    () => getStages(createTxStageKit(dispatchTransactionModal, chainId)),
    [getStages, dispatchTransactionModal, chainId],
  );
  return { txModalStages };
};
