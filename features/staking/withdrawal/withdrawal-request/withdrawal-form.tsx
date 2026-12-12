import { useWatch } from 'react-hook-form';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { StyledFormController } from '../../utils';
import { DexWithdrawal, useWithdrawalDex } from '../withdrawal-dex';
import { ModePicker } from './mode-picker';
import { Submit } from './submit';
import { WithdrawalInput } from './withdrawal-input';
import {
  WithdrawalFormContext,
  useWithdrawalFormContext,
} from './withdrawal-form-context';
import { AllowanceFlowProvider } from './withdrawal-routes';

// a DEX swap is the CowSwap widget, in its own design; the queue is the form
const ModeContent = () => {
  const { control } = useWithdrawalFormContext();
  const mode = useWatch({ control, name: 'mode' });
  const { isAvailable: isDexAvailable } = useWithdrawalDex();

  if (isDexAvailable && mode === 'dex') return <DexWithdrawal />;
  return (
    <>
      <WithdrawalInput />
      <Submit />
    </>
  );
};

export const WithdrawalForm = () => (
  <TransactionStageModalProvider>
    <AllowanceFlowProvider>
      <WithdrawalFormContext>
        <StyledFormController data-testid="requestForm">
          <ModePicker />
          <ModeContent />
        </StyledFormController>
      </WithdrawalFormContext>
    </AllowanceFlowProvider>
  </TransactionStageModalProvider>
);
