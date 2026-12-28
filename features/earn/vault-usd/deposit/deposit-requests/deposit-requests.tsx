import {
  VaultPositionRequests,
  VaultRequestRow,
} from 'features/earn/shared/vault-form-ui';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { useUsdVaultAvailable } from '../../hooks/use-vault-available';
import {
  useUsdVaultDepositRequests,
  useUsdVaultDepositCancel,
  useUsdVaultDepositClaim,
} from '../hooks';
import { USD_VAULT_TOKEN_SYMBOL } from '../../consts';

const CLAIM_TOOLTIP = `${USD_VAULT_TOKEN_SYMBOL} can be claimed to be transferred, used in DeFi, or viewed in your wallet. If not claimed, the vault position isn’t affected, your deposited tokens start earning yield as soon as they enter the vault.`;

export const UsdVaultDepositRequests = () => {
  const { isUsdVaultAvailable } = useUsdVaultAvailable();
  const { cancel, isCanceling } = useUsdVaultDepositCancel();
  const { claim, isClaiming } = useUsdVaultDepositClaim();
  const isBusy = isCanceling || isClaiming;

  const {
    requests: depositRequests,
    pendingRequests,
    totalClaimableShares,
  } = useUsdVaultDepositRequests();

  if (depositRequests.length === 0 || !isUsdVaultAvailable) {
    return null;
  }

  return (
    <VaultPositionRequests>
      {pendingRequests.map((request) => (
        <VaultRequestRow
          key={request.token}
          amount={request.assets}
          symbol={getTokenSymbol(request.token)}
          status="depositing"
          action={{
            label: 'Cancel',
            onClick: () => void cancel(request.assets, request.token),
            disabled: isBusy,
          }}
        />
      ))}
      {totalClaimableShares > 0n && (
        <VaultRequestRow
          amount={totalClaimableShares}
          symbol={USD_VAULT_TOKEN_SYMBOL}
          status="ready"
          tooltip={CLAIM_TOOLTIP}
          action={{
            label: 'Claim',
            onClick: () => void claim(totalClaimableShares),
            disabled: isBusy,
          }}
        />
      )}
    </VaultPositionRequests>
  );
};
