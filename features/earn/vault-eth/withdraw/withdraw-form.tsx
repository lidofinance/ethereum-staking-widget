import { VaultForm } from 'features/earn/shared/vault-form';
import {
  VaultFormSummary,
  VaultFormSummaryRow,
} from 'features/earn/shared/vault-form-ui';
import { WITHDRAWAL_WAITING_TIME_TOOLTIP } from 'modules/mellow-meta-vaults';

import { EthVaultWithdrawFormProvider } from './form-context';
import { EthVaultWithdrawInput } from './withdraw-input';
import { EthVaultWithdrawWillReceive } from './withdraw-will-receive';
import { EthVaultWithdrawSubmitButton } from './withdraw-submit-button';

const EthVaultWithdrawFormContent = () => (
  <VaultForm data-testid="withdraw-form" $gap={20}>
    <VaultFormSummary input={<EthVaultWithdrawInput />}>
      <EthVaultWithdrawWillReceive />
      <VaultFormSummaryRow
        label="Waiting time"
        tooltip={WITHDRAWAL_WAITING_TIME_TOOLTIP}
        testId="waiting-time"
      >
        Instant or up to 72 hours
      </VaultFormSummaryRow>
    </VaultFormSummary>
    <EthVaultWithdrawSubmitButton />
  </VaultForm>
);

export const EthVaultWithdrawForm = () => (
  <EthVaultWithdrawFormProvider>
    <EthVaultWithdrawFormContent />
  </EthVaultWithdrawFormProvider>
);
