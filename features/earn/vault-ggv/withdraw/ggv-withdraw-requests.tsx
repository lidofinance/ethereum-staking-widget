import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultPositionRequests,
  VaultRequestRow,
} from 'features/earn/shared/vault-form-ui';

import { useGGVWithdrawalRequests } from './hooks/use-ggv-withdrawal-requests';
import { useGGVCancelWithdraw } from './hooks/use-ggv-cancel-withdraw';
import { useGGVAvailable } from '../hooks/use-ggv-available';

export const GGV_QUEUE_WAITING_TOOLTIP =
  'Withdrawals usually complete within 3 days, often sooner. You can track progress in your wallet or in the Withdrawal section of the Lido GGV UI.';

// The queue pays out by itself, so a request can only be cancelled
export const GGVWithdrawRequests = () => {
  const { data } = useGGVWithdrawalRequests();
  const { isGGVAvailable } = useGGVAvailable();
  const { cancelGGVWithdraw, isLoading } = useGGVCancelWithdraw();

  const openRequests = data?.requests.openRequests ?? [];
  if (openRequests.length === 0 || !isGGVAvailable) return null;

  return (
    <VaultPositionRequests>
      {openRequests.map((request) => (
        <VaultRequestRow
          key={request.transaction_hash}
          amount={request.metadata.amountOfAssets}
          symbol={TOKEN_SYMBOLS.wsteth}
          status="withdrawing"
          tooltip={GGV_QUEUE_WAITING_TOOLTIP}
          action={{
            label: 'Cancel',
            onClick: () => void cancelGGVWithdraw(request),
            disabled: isLoading,
          }}
        />
      ))}
    </VaultPositionRequests>
  );
};
