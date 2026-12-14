import { DataListRow } from '@lidofinance/lido-app-ui';

import { VaultForm } from 'features/earn/shared/vault-form';

import { STGWithdrawFormProvider } from './form-context';
import { STGWithdrawInput } from './stg-withdraw-input';
import { STGWithdrawWillReceive } from './stg-withdraw-will-receive';
import { STGWithdrawSubmitButton } from './stg-withdraw-submit-button';

export const STGWithdrawForm = () => (
  <STGWithdrawFormProvider>
    <VaultForm $gap={20} data-testid="withdraw-form">
      <STGWithdrawInput>
        <STGWithdrawWillReceive />
        <DataListRow
          label="Waiting time"
          info="Withdrawals take up to 72 hours to process. Once ready, your funds can be claimed in the Lido UI"
          dataTestId={{ root: 'waiting-time' }}
          value="up to 72 hours"
        />
      </STGWithdrawInput>
      <STGWithdrawSubmitButton />
    </VaultForm>
  </STGWithdrawFormProvider>
);
