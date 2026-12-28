import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultPositionRequests,
  VaultRequestRow,
  VaultRequestsActionRow,
} from 'features/earn/shared/vault-form-ui';

import { useEthVaultWithdrawRequests } from './hooks/use-withdraw-requests';
import { useEthVaultAvailable } from '../hooks/use-vault-available';
import { useEthVaultWithdrawClaim } from './hooks/use-withdraw-claim';
import { useEthVaultWithdrawClaimAll } from './hooks/use-withdraw-claim-all';
import { ETH_VAULT_TOKEN_SYMBOL } from '../consts';

const TOOLTIP_TEXT =
  'The final claimable wstETH may differ slightly, since your request continues earning until processing is complete.';

export const EthVaultWithdrawRequests = () => {
  const { isEthVaultAvailable } = useEthVaultAvailable();
  const { data: requestsData } = useEthVaultWithdrawRequests();
  const { withdrawClaim, isClaiming: isClaimingSingle } =
    useEthVaultWithdrawClaim();
  const { withdrawClaimAll, isClaiming: isClaimingAll } =
    useEthVaultWithdrawClaimAll();
  const isClaiming = isClaimingSingle || isClaimingAll;

  const requests = requestsData?.requests || [];
  const claimableRequests = requestsData?.claimableRequests || [];
  const pendingRequests = requestsData?.pendingRequests || [];

  if (requests.length === 0 || !isEthVaultAvailable) return null;

  return (
    <VaultPositionRequests>
      {pendingRequests.map((request) => (
        <VaultRequestRow
          key={request.timestamp}
          amount={request.shares}
          symbol={ETH_VAULT_TOKEN_SYMBOL}
          status="withdrawing"
          tooltip={TOOLTIP_TEXT}
        />
      ))}
      {claimableRequests.map((request) => (
        <VaultRequestRow
          key={request.timestamp}
          amount={request.assets}
          symbol={TOKEN_SYMBOLS.wsteth}
          status="ready"
          action={{
            label: 'Claim',
            onClick: () =>
              void withdrawClaim({
                amount: request.assets,
                timestamp: Number(request.timestamp),
              }),
            disabled: isClaiming,
          }}
        />
      ))}
      {claimableRequests.length > 1 && (
        <VaultRequestsActionRow
          text={`${claimableRequests.length} requests ready to claim`}
          label="Claim all"
          onClick={() => void withdrawClaimAll()}
          disabled={isClaiming}
        />
      )}
    </VaultPositionRequests>
  );
};
