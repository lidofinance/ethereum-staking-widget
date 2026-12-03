import { TransactionStageModalProvider } from '../utils';

import { Submit } from './submit';
import { WrapAmounts } from './wrap-amounts';
import { WrapFormContext } from './wrap-form-context';
import { WrapFormController } from './styles';

export const WrapForm = () => (
  <TransactionStageModalProvider>
    <WrapFormContext>
      <WrapFormController>
        <WrapAmounts />
        <Submit />
      </WrapFormController>
    </WrapFormContext>
  </TransactionStageModalProvider>
);
