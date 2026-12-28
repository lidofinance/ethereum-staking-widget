import { VaultForm } from 'features/earn/shared/vault-form';

import { EthDepositFormProvider } from './form-context';
import { EthVaultDepositInputGroup } from './deposit-input-group';
import { EthVaultDepositWillReceive } from './deposit-will-receive';
import { EthVaultDepositSubmitButton } from './deposit-submit-button';

export const EthVaultDepositForm = () => (
  <EthDepositFormProvider>
    <VaultForm data-testid="deposit-form" $gap={20}>
      <EthVaultDepositInputGroup>
        <EthVaultDepositWillReceive />
      </EthVaultDepositInputGroup>
      <EthVaultDepositSubmitButton />
    </VaultForm>
  </EthDepositFormProvider>
);
