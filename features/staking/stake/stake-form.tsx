import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { DualGovernanceBanner } from '../banners';
import { StyledFormController } from '../utils';
import { StakeFormContext } from './stake-form-context';
import { StakeTxInfo } from './stake-tx-info';
import { StakeInput } from './stake-input';
import { Submit } from './submit';

export const StakeForm = () => {
  return (
    <TransactionStageModalProvider>
      <StakeFormContext>
        <StyledFormController data-testid="stakeForm">
          <StakeInput />
          <DualGovernanceBanner />
          <StakeTxInfo />
          <Submit />
        </StyledFormController>
      </StakeFormContext>
    </TransactionStageModalProvider>
  );
};
