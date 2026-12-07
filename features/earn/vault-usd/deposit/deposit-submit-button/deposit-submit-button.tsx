import {
  VaultFormSubmit,
  getDepositBlockedMessage,
} from 'features/earn/shared/vault-form-ui';

import { useUsdVaultAvailable } from '../../hooks/use-vault-available';
import { useUSDDepositForm } from '../form-context';
import { useUsdVaultDepositRequests } from '../hooks';

export const UsdVaultDepositSubmitButton = () => {
  const { isDepositLockedForCurrentToken, token } = useUSDDepositForm();
  const { claimableRequests } = useUsdVaultDepositRequests();
  const { isUsdVaultAvailable, isDepositEnabled, depositPauseReasonText } =
    useUsdVaultAvailable();

  return (
    <VaultFormSubmit
      action="deposit"
      isVaultAvailable={isUsdVaultAvailable}
      disabled={!isDepositEnabled}
      blockedMessage={getDepositBlockedMessage({
        isVaultAvailable: isUsdVaultAvailable,
        isDepositEnabled,
        depositPauseReasonText,
      })}
      lockedTooltip={
        isDepositLockedForCurrentToken &&
        `You already have a pending request in ${token}. To create a new deposit, please select a different token or cancel the existing deposit.`
      }
    >
      {claimableRequests.length > 0 ? 'Claim and Deposit' : `Deposit ${token}`}
    </VaultFormSubmit>
  );
};
