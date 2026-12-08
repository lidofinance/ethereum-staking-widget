import {
  VaultFormSubmit,
  getWithdrawBlockedMessage,
} from 'features/earn/shared/vault-form-ui';

import { useEthVaultAvailable } from '../hooks/use-vault-available';

export const EthVaultWithdrawSubmitButton = () => {
  const { isEthVaultAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useEthVaultAvailable();

  return (
    <VaultFormSubmit
      action="withdraw"
      isVaultAvailable={isEthVaultAvailable}
      disabled={!isWithdrawEnabled}
      blockedMessage={getWithdrawBlockedMessage({
        isVaultAvailable: isEthVaultAvailable,
        isWithdrawEnabled,
        withdrawPauseReasonText,
      })}
    >
      Request withdrawal
    </VaultFormSubmit>
  );
};
