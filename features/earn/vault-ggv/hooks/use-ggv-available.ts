import { EARN_VAULT_GGV_SLUG as VAULT_NAME } from '../../consts';
import { useVaultAvailable } from 'features/earn/shared/hooks/use-vault-available';

export const useGGVAvailable = () => {
  const {
    isVaultAvailable: isGGVAvailable,
    isVaultDeprecated,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  } = useVaultAvailable({ vaultName: VAULT_NAME, contractName: 'ggvVault' });

  return {
    isGGVAvailable,
    isVaultDeprecated,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  };
};
