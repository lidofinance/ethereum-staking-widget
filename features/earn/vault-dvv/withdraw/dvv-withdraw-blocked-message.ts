import { getWithdrawBlockedMessage } from 'features/earn/shared/vault-form-ui';

import { useDVVWithdrawLimit } from './hooks/use-dvv-withdraw-limit';
import { useDVVAvailable } from '../hooks/use-dvv-available';

// Why a withdrawal is not possible now, or undefined
export const useDVVWithdrawBlockedMessage = (): string | undefined => {
  const { isDVVAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useDVVAvailable();
  const { data } = useDVVWithdrawLimit();

  return getWithdrawBlockedMessage({
    isVaultAvailable: isDVVAvailable,
    // the contract can pause withdrawals too
    isWithdrawEnabled: isWithdrawEnabled && !data?.isWithdrawalPaused,
    withdrawPauseReasonText,
  });
};
