import { useWatch } from 'react-hook-form';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { Submit } from './submit';
import { WrapAmounts } from './wrap-amounts';
import { WrapFormContext, useWrapFormContext } from './wrap-form-context';
import { isUnwrap } from './wrap-routes';
import { WrapFormController } from './styles';

const WrapFormBody = () => {
  const { control } = useWrapFormContext();
  const tokenIn = useWatch({ control, name: 'tokenIn' });
  return (
    <WrapFormController
      data-testid={isUnwrap(tokenIn) ? 'unwrapForm' : 'wrapForm'}
    >
      <WrapAmounts />
      <Submit />
    </WrapFormController>
  );
};

export const WrapForm = () => (
  <TransactionStageModalProvider>
    <WrapFormContext>
      <WrapFormBody />
    </WrapFormContext>
  </TransactionStageModalProvider>
);
