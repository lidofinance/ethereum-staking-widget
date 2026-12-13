import { VaultForm } from 'features/earn/shared/vault-form';

import { DVVWithdrawFormProvider } from './form-context';
import { DVVWithdrawInput } from './dvv-withdraw-input';
import { DVVWithdrawWillReceive } from './dvv-withdraw-will-receive';
import { DVVWithdrawSubmitButton } from './dvv-withdraw-submit';

export const DVVWithdrawForm = () => (
  <DVVWithdrawFormProvider>
    <VaultForm $gap={20} data-testid="withdraw-form">
      <DVVWithdrawInput>
        <DVVWithdrawWillReceive />
      </DVVWithdrawInput>
      <DVVWithdrawSubmitButton />
    </VaultForm>
  </DVVWithdrawFormProvider>
);
