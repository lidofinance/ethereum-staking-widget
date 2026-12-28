import { getWithdrawBlockedMessage } from 'features/earn/shared/vault-form-ui';

import { useSTGAvailable } from '../hooks/use-stg-available';

// Why a withdrawal is not possible now, or undefined
export const useSTGWithdrawBlockedMessage = (): string | undefined => {
  const { isSTGAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useSTGAvailable();

  return getWithdrawBlockedMessage({
    isVaultAvailable: isSTGAvailable,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  });
};
