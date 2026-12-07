import { useDappStatus } from 'modules/web3';
import { FormatToken } from 'shared/formatters/format-token';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import {
  VaultAmountInput,
  VaultTokenChip,
} from 'features/earn/shared/vault-form-ui';

import { useGGVPosition } from '../hooks/use-ggv-position';
import { GGV_TOKEN_SYMBOL } from '../consts';
import { useGGVWithdrawForm } from './form-context';

export const GGVWithdrawInput = () => {
  const { isWalletConnected } = useDappStatus();
  const { data } = useGGVPosition();
  const { withdrawCapacity, minimumShares } = useGGVWithdrawForm();

  return (
    <VaultAmountInput
      label="Withdraw amount"
      decimals={18}
      maxAmount={data?.sharesBalance}
      // the vault liquidity changes without a change in the user balance
      limits={[withdrawCapacity, minimumShares]}
      testId="withdraw-input"
      tokenSelector={<VaultTokenChip token={GGV_TOKEN_SYMBOL} />}
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={data?.sharesBalance}
            symbol={GGV_TOKEN_SYMBOL}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.ggvWithdrawInputMaxClick);
      }}
    />
  );
};
