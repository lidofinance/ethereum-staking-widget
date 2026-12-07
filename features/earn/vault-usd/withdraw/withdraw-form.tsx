import { VaultForm } from 'features/earn/shared/vault-form';
import { VaultFormSummary } from 'features/earn/shared/vault-form-ui';

import { UsdVaultWithdrawFormProvider } from './form-context';
import { UsdVaultWithdrawInput } from './withdraw-input';
import { UsdVaultWithdrawWillReceive } from './withdraw-will-receive';
import { UsdVaultWithdrawWaitingTime } from './withdraw-waiting-time';
import { UsdVaultWithdrawSubmitButton } from './withdraw-submit-button';

const UsdVaultWithdrawFormContent = () => (
  <VaultForm data-testid="withdraw-form" $gap={20}>
    <VaultFormSummary input={<UsdVaultWithdrawInput />}>
      <UsdVaultWithdrawWillReceive />
      <UsdVaultWithdrawWaitingTime />
    </VaultFormSummary>
    <UsdVaultWithdrawSubmitButton />
  </VaultForm>
);

export const UsdVaultWithdrawForm = () => (
  <UsdVaultWithdrawFormProvider>
    <UsdVaultWithdrawFormContent />
  </UsdVaultWithdrawFormProvider>
);
