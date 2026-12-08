import {
  VaultPositionRequests,
  VaultRequestRow,
} from 'features/earn/shared/vault-form-ui';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { useSTGAvailable } from '../../hooks/use-stg-available';
import {
  useDepositRequests,
  useSTGDepositCancel,
  useSTGDepositClaim,
} from '../hooks';
import { STG_TOKEN_SYMBOL } from '../../consts';

const CLAIM_TOOLTIP = `${STG_TOKEN_SYMBOL} can be claimed to be transferred, used in DeFi, or viewed in your wallet. If not claiming, the vault position isn’t affected, your deposited tokens start earning yield as soon as they enter the vault.`;

export const STGDepositRequests = () => {
  const { isSTGAvailable } = useSTGAvailable();
  const { cancel, isCanceling } = useSTGDepositCancel();
  const { claim, isClaiming } = useSTGDepositClaim();
  const isBusy = isCanceling || isClaiming;

  const {
    requests: depositRequests,
    pendingRequests,
    totalClaimableStrethShares,
  } = useDepositRequests();

  if (depositRequests.length === 0 || !isSTGAvailable) {
    return null;
  }

  return (
    <VaultPositionRequests>
      {pendingRequests
        // a claimable request is part of the strETH row below
        .filter((request) => !request.isClaimable)
        .map((request) => (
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
      {totalClaimableStrethShares > 0n && (
        <VaultRequestRow
          amount={totalClaimableStrethShares}
          symbol={STG_TOKEN_SYMBOL}
          status="ready"
          tooltip={CLAIM_TOOLTIP}
          action={{
            label: 'Claim',
            onClick: () => void claim(totalClaimableStrethShares),
            disabled: isBusy,
          }}
        />
      )}
    </VaultPositionRequests>
  );
};
