import { VaultForm } from 'features/earn/shared/vault-form';

import { GGVWithdrawFormProvider } from './form-context';
import { GGVWithdrawInput } from './ggv-withdraw-input';
import { GGVWithdrawWillReceive } from './ggv-withdraw-will-receive';
import { GGVWithdrawSubmitButton } from './ggv-withdraw-submit';
import { GGVWithdrawWaitingTime } from './ggv-withdraw-waiting-time';

export const GGVWithdrawForm = () => (
  <GGVWithdrawFormProvider>
    <VaultForm $gap={20} data-testid="withdraw-form">
      <GGVWithdrawInput>
        <GGVWithdrawWillReceive />
        <GGVWithdrawWaitingTime />
      </GGVWithdrawInput>
      <GGVWithdrawSubmitButton />
    </VaultForm>
  </GGVWithdrawFormProvider>
);
