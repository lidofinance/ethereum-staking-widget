import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultFormSubmit,
  getDepositBlockedMessage,
} from 'features/earn/shared/vault-form-ui';

import { useEthVaultAvailable } from '../../hooks/use-vault-available';
import { useETHDepositForm } from '../form-context';
import { useEthVaultDepositRequests } from '../hooks';

export const EthVaultDepositSubmitButton = () => {
  const { isDepositLockedForCurrentToken, token } = useETHDepositForm();
  // stETH deposits go through the wstETH queue, so check wstETH for claimable request state
  const { claimableRequests } = useEthVaultDepositRequests();
  const { isEthVaultAvailable, isDepositEnabled, depositPauseReasonText } =
    useEthVaultAvailable();

  // stETH is wrapped into wstETH on deposit, so clarify that in the tooltip
  const tokenDisplayName =
    token === TOKEN_SYMBOLS.steth
      ? 'stETH (which is wrapped into wstETH)'
      : token;

  return (
    <VaultFormSubmit
      action="deposit"
      isVaultAvailable={isEthVaultAvailable}
      disabled={!isDepositEnabled}
      blockedMessage={getDepositBlockedMessage({
        isVaultAvailable: isEthVaultAvailable,
        isDepositEnabled,
        depositPauseReasonText,
      })}
      lockedTooltip={
        isDepositLockedForCurrentToken &&
        `You already have a pending request in ${tokenDisplayName}. To create a new deposit, please select a different token or cancel the existing deposit.`
      }
    >
      {claimableRequests.length > 0 ? 'Claim and Deposit' : `Deposit ${token}`}
    </VaultFormSubmit>
  );
};
