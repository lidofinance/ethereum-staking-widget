import { DualGovernanceBanner } from '../banners';
import { StakeFormContext } from './stake-form-context';
import { StakeTxInfo } from './stake-tx-info';
import { StakeInput } from './stake-input';
import { Submit } from './submit';

import { StyledFormController, TransactionStageModalProvider } from '../utils';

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
