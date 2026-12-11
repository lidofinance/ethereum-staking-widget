import type { useTxModalStages } from 'shared/transaction-stage-modal';

export type TxModalStages = ReturnType<
  typeof useTxModalStages
>['txModalStages'];
