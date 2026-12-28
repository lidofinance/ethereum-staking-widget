import {
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import { vaultTxAmount } from './deposit-modal-stages';

export type SingleStepModalStagesArgs = Pick<
  TxFlowModalStagesArgs<unknown>,
  'dispatch' | 'chainId' | 'retry'
> & {
  /** the one step of the flow */
  stepId: string;
  amount: bigint;
  /** the token of the amount line, by its key or its symbol */
  token: string;
};

/** the stages of a claim: of withdrawn assets or of deposited shares */
export const claimModalStages = <TData,>({
  stepId,
  amount,
  token,
  ...args
}: SingleStepModalStagesArgs) => {
  const amountLine = vaultTxAmount(amount, token);
  return txFlowModalStages<TData>({
    ...txOutcomeTexts('Claim', amountLine),
    ...args,
    steps: {
      [stepId]: txStepTexts(
        { sign: 'You are claiming', pending: 'Claiming in progress' },
        amountLine,
      ),
    },
    success: { title: 'Claim complete', subTitle: amountLine },
  });
};

/** the stages of a deposit request cancel */
export const depositCancelModalStages = <TData,>({
  stepId,
  amount,
  token,
  ...args
}: SingleStepModalStagesArgs) => {
  const amountLine = vaultTxAmount(amount, token);
  return txFlowModalStages<TData>({
    ...txOutcomeTexts('Cancellation', amountLine),
    ...args,
    steps: {
      [stepId]: txStepTexts(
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
