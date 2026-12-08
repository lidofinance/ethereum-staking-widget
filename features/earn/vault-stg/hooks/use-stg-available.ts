import { EARN_VAULT_STG_SLUG as VAULT_NAME } from '../../consts';
import { useVaultAvailable } from 'features/earn/shared/hooks/use-vault-available';

export const useSTGAvailable = () => {
  const {
    isVaultAvailable: isSTGAvailable,
    isVaultDeprecated,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  } = useVaultAvailable({ vaultName: VAULT_NAME, contractName: 'stgVault' });

  return {
    isSTGAvailable,
    isVaultDeprecated,
    isWithdrawEnabled,
    withdrawPauseReasonText,
  };
};
