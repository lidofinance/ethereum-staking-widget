import { EARN_VAULT_DVV_SLUG as VAULT_NAME } from '../../consts';
import { useVaultAvailable } from 'features/earn/shared/hooks/use-vault-available';

export const useDVVAvailable = () => {
  const {
    isVaultAvailable: isDVVAvailable,
    isVaultDeprecated,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  } = useVaultAvailable({ vaultName: VAULT_NAME, contractName: 'dvvVault' });

  return {
    isDVVAvailable,
    isVaultDeprecated,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  };
};
