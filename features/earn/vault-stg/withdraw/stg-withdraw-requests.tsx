import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultPositionRequests,
  VaultRequestRow,
  VaultRequestsActionRow,
} from 'features/earn/shared/vault-form-ui';

import { useSTGWithdrawRequests } from './hooks/use-stg-withdraw-requests';
import { useSTGWithdrawClaimAll } from './hooks/use-stg-withdraw-claim-all';
import { useSTGWithdrawClaim } from './hooks/use-stg-withdraw-claim';
import { useSTGAvailable } from '../hooks/use-stg-available';
import { STG_TOKEN_SYMBOL } from '../consts';

const TOOLTIP_TEXT =
  'The final claimable wstETH may differ slightly, since your request continues earning until processing is complete.';

export const STGWithdrawRequests = () => {
  const { isSTGAvailable } = useSTGAvailable();
  const { data } = useSTGWithdrawRequests();
  const { withdrawClaimAll, isClaiming: isClaimingAll } =
    useSTGWithdrawClaimAll();
  const { withdrawClaim, isClaiming: isClaimingSingle } = useSTGWithdrawClaim();
  const isClaiming = isClaimingSingle || isClaimingAll;

  const requests = data?.requests || [];
  const claimableRequests = data?.claimableRequests || [];
  const pendingRequests = data?.pendingRequests || [];

  if (requests.length === 0 || !isSTGAvailable) return null;

  return (
    <VaultPositionRequests>
      {pendingRequests.map((request) => (
        <VaultRequestRow
          key={request.timestamp}
          amount={request.shares}
          symbol={STG_TOKEN_SYMBOL}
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
