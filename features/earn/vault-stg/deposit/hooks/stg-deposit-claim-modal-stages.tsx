import { vaultTxAmount } from 'modules/mellow-meta-vaults/hooks/deposit-modal-stages';
import {
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import { STG_TOKEN_SYMBOL } from '../../consts';

export const STG_DEPOSIT_CLAIM_STEP = 'claim-shares';

type STGDepositClaimModalStagesArgs = Pick<
  TxFlowModalStagesArgs<unknown>,
  'dispatch' | 'chainId' | 'retry'
> & {
  /** the strETH shares */
  amount: bigint;
};

export const stgDepositClaimModalStages = ({
  amount,
  ...args
}: STGDepositClaimModalStagesArgs) => {
  const amountLine = vaultTxAmount(amount, STG_TOKEN_SYMBOL);
  return txFlowModalStages({
    ...txOutcomeTexts('Claim', amountLine),
    ...args,
    steps: {
      [STG_DEPOSIT_CLAIM_STEP]: txStepTexts(
        { sign: 'You are claiming', pending: 'Claiming in progress' },
        amountLine,
      ),
    },
    success: { title: 'Claim complete', subTitle: amountLine },
  });
};
