import { VaultFormSubmit } from 'features/earn/shared/vault-form-ui';

import { useSTGAvailable } from '../hooks/use-stg-available';
import { useSTGWithdrawBlockedMessage } from './stg-withdraw-blocked-message';

export const STGWithdrawSubmitButton = () => {
  const { isSTGAvailable } = useSTGAvailable();
  const blockedMessage = useSTGWithdrawBlockedMessage();

  return (
    <VaultFormSubmit
      action="withdraw"
      isVaultAvailable={isSTGAvailable}
      blockedMessage={blockedMessage}
      showSecurityNote={false}
    >
      Request withdrawal
    </VaultFormSubmit>
  );
};
