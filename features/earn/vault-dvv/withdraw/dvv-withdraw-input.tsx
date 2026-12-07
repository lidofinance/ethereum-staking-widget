import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useDappStatus } from 'modules/web3';
import { FormatToken } from 'shared/formatters/format-token';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import {
  VaultAmountInput,
  VaultTokenChip,
} from 'features/earn/shared/vault-form-ui';

import { useDVVPosition } from '../hooks/use-dvv-position';

export const DVVWithdrawInput = () => {
  const { isWalletConnected } = useDappStatus();
  const { sharesBalance } = useDVVPosition();

  return (
    <VaultAmountInput
      label="Withdraw amount"
      decimals={18}
      maxAmount={sharesBalance}
      testId="withdraw-input"
      tokenSelector={<VaultTokenChip token={TOKEN_SYMBOLS.dvsteth} />}
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={sharesBalance}
            symbol={TOKEN_SYMBOLS.dvsteth}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.dvvWithdrawInputMaxClick);
      }}
    />
  );
};
