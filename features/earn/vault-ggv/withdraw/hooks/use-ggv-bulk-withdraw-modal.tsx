import type { Hash } from 'viem';

import {
  TransactionModalTransitStage,
  useTransactionModalStage,
} from 'shared/transaction-modal/hooks/use-transaction-modal-stage';
import { getGeneralTransactionModalStages } from 'shared/transaction-modal/hooks/get-general-transaction-modal-stages';
import { TxStageSignOperationAmount } from 'shared/transaction-modal/tx-stages-composed/tx-stage-amount-operation';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { VaultCustomTxStageSuccess } from 'features/earn/shared/vault-custom-tx-stage-success';
import { FormatToken } from 'shared/formatters';
import { GGV_TOKEN_SYMBOL } from '../../consts';

const STAGE_OPERATION_ARGS = {
  willReceiveToken: TOKEN_SYMBOLS.weth,
  token: GGV_TOKEN_SYMBOL,
  operationText: 'Withdrawing',
};

const getTxModalStagesBulkWithdraw = (
  transitStage: TransactionModalTransitStage,
) => ({
  ...getGeneralTransactionModalStages(transitStage),

  sign: (amount: bigint, willReceive: bigint) =>
    transitStage(
      <TxStageSignOperationAmount
        {...STAGE_OPERATION_ARGS}
        willReceive={willReceive}
        showOperationInDescription={false}
        amount={amount}
      />,
    ),

  pending: (
    amount: bigint,
    willReceive: bigint,
    txHash?: Hash,
    isAA?: boolean,
  ) =>
    transitStage(
      <TxStageSignOperationAmount
        {...STAGE_OPERATION_ARGS}
        willReceive={willReceive}
        showOperationInDescription={false}
        amount={amount}
        isPending
        isAA={isAA}
        txHash={txHash}
      />,
    ),

  // The WETH amount is the balance change. Without it, show only the burned GG.
  success: (amount: bigint, received?: bigint, txHash?: Hash) =>
    transitStage(
      <VaultCustomTxStageSuccess
        txHash={txHash}
        title="Withdrawal was successful"
        description={
          <>
            You exchanged{' '}
            <FormatToken amount={amount} symbol={GGV_TOKEN_SYMBOL} /> for{' '}
            {received != null ? (
              <FormatToken amount={received} symbol={TOKEN_SYMBOLS.weth} />
            ) : (
              TOKEN_SYMBOLS.weth
            )}
            .
          </>
        }
      />,
      {
        isClosableOnLedger: true,
      },
    ),
});

export const useTxModalStagesGGVBulkWithdraw = () => {
  return useTransactionModalStage(getTxModalStagesBulkWithdraw);
};
