import { VaultForm } from 'features/earn/shared/vault-form';

import { UsdVaultDepositFormProvider } from './form-context';
import { UsdVaultDepositWillReceive } from './deposit-will-receive';
import { UsdVaultDepositInputGroup } from './deposit-input-group';
import { UsdVaultDepositSubmitButton } from './deposit-submit-button';
import { UsdVaultDepositTimeRow } from './deposit-time-row';

export const UsdVaultDepositForm = () => (
  <UsdVaultDepositFormProvider>
    <VaultForm data-testid="deposit-form" $gap={20}>
      <UsdVaultDepositInputGroup>
        <UsdVaultDepositWillReceive />
        <UsdVaultDepositTimeRow />
      </UsdVaultDepositInputGroup>
      <UsdVaultDepositSubmitButton />
    </VaultForm>
  </UsdVaultDepositFormProvider>
);
