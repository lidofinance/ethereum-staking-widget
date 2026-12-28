import { vaultTxAmount } from 'modules/mellow-meta-vaults/hooks/deposit-modal-stages';
import {
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import type { STGDepositTokens } from '../../consts';

export const STG_DEPOSIT_CANCEL_STEP = 'cancel-deposit';

type STGDepositCancelModalStagesArgs = Pick<
  TxFlowModalStagesArgs<unknown>,
  'dispatch' | 'chainId' | 'retry'
> & {
  amount: bigint;
  token: STGDepositTokens;
};

export const stgDepositCancelModalStages = ({
  amount,
  token,
  ...args
}: STGDepositCancelModalStagesArgs) => {
  const amountLine = vaultTxAmount(amount, token);
  return txFlowModalStages({
    ...txOutcomeTexts('Cancellation', amountLine),
    ...args,
    steps: {
      [STG_DEPOSIT_CANCEL_STEP]: txStepTexts(
        {
          sign: 'You are cancelling a deposit request',
          pending: 'Cancelling deposit request',
        },
        amountLine,
      ),
    },
    success: {
      title: 'Deposit request has been cancelled',
      subTitle: amountLine,
    },
  });
};
