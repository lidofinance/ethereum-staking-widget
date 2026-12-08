import { VaultFormSubmit } from 'features/earn/shared/vault-form-ui';

import { useGGVAvailable } from '../hooks/use-ggv-available';
import { useGGVWithdrawBlockedMessage } from './ggv-withdraw-blocked-message';

export const GGVWithdrawSubmitButton = () => {
  const { isGGVAvailable } = useGGVAvailable();
  const blockedMessage = useGGVWithdrawBlockedMessage();

  return (
    <VaultFormSubmit
      action="withdraw"
      isVaultAvailable={isGGVAvailable}
      blockedMessage={blockedMessage}
      showSecurityNote={false}
    >
      Withdraw
    </VaultFormSubmit>
  );
};
