import {
  VaultPositionRequests,
  VaultRequestRow,
  VaultRequestsActionRow,
} from 'features/earn/shared/vault-form-ui';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { USD_WITHDRAW_TOKEN_TEXT } from './consts';
import { useUsdVaultWithdrawRequests } from './hooks/use-withdraw-requests';
import { useUsdVaultAvailable } from '../hooks/use-vault-available';
import { useUsdVaultWithdrawClaim } from './hooks/use-withdraw-claim';
import { useUsdVaultWithdrawClaimAll } from './hooks/use-withdraw-claim-all';
import { USD_VAULT_TOKEN_SYMBOL } from '../consts';

export const UsdVaultWithdrawRequests = () => {
  const { isUsdVaultAvailable } = useUsdVaultAvailable();
  const { data } = useUsdVaultWithdrawRequests();
  const { withdrawClaim, isClaiming: isClaimingSingle } =
    useUsdVaultWithdrawClaim();
  const { withdrawClaimAll, isClaiming: isClaimingAll } =
    useUsdVaultWithdrawClaimAll();
  const isClaiming = isClaimingSingle || isClaimingAll;

  const { requests, claimableRequests, pendingRequests } = data;

  if (requests.length === 0 || !isUsdVaultAvailable) return null;

  return (
    <VaultPositionRequests>
      {pendingRequests.map((request) => (
        <VaultRequestRow
          key={`${request.token}-${request.timestamp}`}
          amount={request.shares}
          symbol={USD_VAULT_TOKEN_SYMBOL}
          status="withdrawing"
          // each request has its own payout token
          tooltip={USD_WITHDRAW_TOKEN_TEXT[request.token].willReceiveHelp}
        />
      ))}
      {claimableRequests.map((request) => (
        <VaultRequestRow
          key={`${request.token}-${request.timestamp}`}
          amount={request.assets}
          symbol={getTokenSymbol(request.token)}
          status="ready"
          action={{
            label: 'Claim',
            onClick: () =>
              void withdrawClaim({
                amount: request.assets,
                timestamp: Number(request.timestamp),
                token: request.token,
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
