import { AWAITING_BLOCK_CONFIRMATION } from './types';

import type { ReactNode } from 'react';
import type {
  TxFlowModalStagesArgs,
  TxStepModalTexts,
} from './tx-flow-modal-stages';

type StepTitles = { sign: ReactNode; pending: ReactNode };

/** a step's sign and pending stages, with the same amount line under both */
export const txStepTexts = (
  titles: StepTitles,
  subTitle?: ReactNode,
): TxStepModalTexts => ({
  sign: {
    title: titles.sign,
    subTitle,
    description: 'Proceed in your wallet',
  },
  pending: {
    title: titles.pending,
    subTitle,
    description: AWAITING_BLOCK_CONFIRMATION,
  },
});

type OutcomeTexts = Pick<
  TxFlowModalStagesArgs<unknown>,
  'multisig' | 'failure' | 'rejected'
>;

/** the stages of an action that did not land, e.g. `action` is "Deposit" */
export const txOutcomeTexts = (
  action: string,
  subTitle?: ReactNode,
): OutcomeTexts => ({
  multisig: {
    title: `${action} proposed`,
    subTitle,
    description: 'Confirm the transaction in your multisig wallet',
  },
  failure: { title: `${action} failed`, subTitle },
  rejected: { title: `${action} rejected` },
});
