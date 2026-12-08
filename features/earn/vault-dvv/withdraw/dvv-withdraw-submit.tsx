import { VaultFormSubmit } from 'features/earn/shared/vault-form-ui';

import { useDVVAvailable } from '../hooks/use-dvv-available';
import { useDVVWithdrawBlockedMessage } from './dvv-withdraw-blocked-message';

export const DVVWithdrawSubmitButton = () => {
  const { isDVVAvailable } = useDVVAvailable();
  const blockedMessage = useDVVWithdrawBlockedMessage();

  return (
    <VaultFormSubmit
      action="withdraw"
      isVaultAvailable={isDVVAvailable}
      blockedMessage={blockedMessage}
      showSecurityNote={false}
    >
      Withdraw
    </VaultFormSubmit>
  );
};
