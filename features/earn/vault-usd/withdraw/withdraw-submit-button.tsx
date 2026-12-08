import {
  VaultFormSubmit,
  getWithdrawBlockedMessage,
} from 'features/earn/shared/vault-form-ui';

import { useUsdVaultAvailable } from '../hooks/use-vault-available';

export const UsdVaultWithdrawSubmitButton = () => {
  const { isUsdVaultAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useUsdVaultAvailable();

  return (
    <VaultFormSubmit
      action="withdraw"
      isVaultAvailable={isUsdVaultAvailable}
      disabled={!isWithdrawEnabled}
      blockedMessage={getWithdrawBlockedMessage({
        isVaultAvailable: isUsdVaultAvailable,
        isWithdrawEnabled,
        withdrawPauseReasonText,
      })}
    >
      Request withdrawal
    </VaultFormSubmit>
  );
};
