import { useDappStatus } from 'modules/web3';
import { FormatToken } from 'shared/formatters/format-token';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import {
  VaultAmountInput,
  VaultTokenChip,
} from 'features/earn/shared/vault-form-ui';

import { STG_TOKEN_SYMBOL } from '../consts';
import { useSTGPosition } from '../hooks/use-stg-position';

export const STGWithdrawInput = () => {
  const { strethSharesBalance: maxAmount } = useSTGPosition();
  const { isWalletConnected } = useDappStatus();

  return (
    <VaultAmountInput
      label="Withdraw amount"
      decimals={18}
      maxAmount={maxAmount}
      testId="withdraw-input"
      tokenSelector={<VaultTokenChip token={STG_TOKEN_SYMBOL} />}
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={maxAmount}
            symbol={STG_TOKEN_SYMBOL}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalMax);
      }}
    />
  );
};
