import { DataListRow } from '@lidofinance/lido-app-ui';

import { VaultForm } from 'features/earn/shared/vault-form';
import { WITHDRAWAL_WAITING_TIME_TOOLTIP } from 'modules/mellow-meta-vaults';

import { EthVaultWithdrawFormProvider } from './form-context';
import { EthVaultWithdrawInput } from './withdraw-input';
import { EthVaultWithdrawWillReceive } from './withdraw-will-receive';
import { EthVaultWithdrawSubmitButton } from './withdraw-submit-button';

const EthVaultWithdrawFormContent = () => (
  <VaultForm data-testid="withdraw-form" $gap={20}>
    <EthVaultWithdrawInput>
      <EthVaultWithdrawWillReceive />
      <DataListRow
        label="Waiting time"
        info={WITHDRAWAL_WAITING_TIME_TOOLTIP}
        dataTestId={{ root: 'waiting-time' }}
        value="Instant or up to 72 hours"
      />
    </EthVaultWithdrawInput>
    <EthVaultWithdrawSubmitButton />
  </VaultForm>
);

export const EthVaultWithdrawForm = () => (
  <EthVaultWithdrawFormProvider>
    <EthVaultWithdrawFormContent />
  </EthVaultWithdrawFormProvider>
);
