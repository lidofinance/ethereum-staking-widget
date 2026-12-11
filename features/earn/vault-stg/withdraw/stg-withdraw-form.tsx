import { VaultForm } from 'features/earn/shared/vault-form';
import {
  VaultFormSummary,
  VaultFormSummaryRow,
} from 'features/earn/shared/vault-form-ui';

import { STGWithdrawFormProvider } from './form-context';
import { STGWithdrawInput } from './stg-withdraw-input';
import { STGWithdrawWillReceive } from './stg-withdraw-will-receive';
import { STGWithdrawSubmitButton } from './stg-withdraw-submit-button';

export const STGWithdrawForm = () => (
  <STGWithdrawFormProvider>
    <VaultForm $gap={20} data-testid="withdraw-form">
      <VaultFormSummary input={<STGWithdrawInput />}>
        <STGWithdrawWillReceive />
        <VaultFormSummaryRow
          label="Waiting time"
          tooltip="Withdrawals take up to 72 hours to process. Once ready, your funds can be claimed in the Lido UI"
          testId="waiting-time"
        >
          up to 72 hours
        </VaultFormSummaryRow>
      </VaultFormSummary>
      <STGWithdrawSubmitButton />
    </VaultForm>
  </STGWithdrawFormProvider>
);
