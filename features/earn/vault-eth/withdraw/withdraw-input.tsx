import { useWatch } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { FormatPrice } from 'shared/formatters/format-price';
import { FormatToken } from 'shared/formatters/format-token';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { getTokenDecimals } from 'utils/token-decimals';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import {
  VaultAmountInput,
  VaultTokenChip,
} from 'features/earn/shared/vault-form-ui';

import { EthVaultWithdrawFormValues } from './form-context/types';
import { useEthVaultPreviewWithdraw } from './hooks/use-preview-withdraw';
import { useEthVaultPosition } from '../hooks/use-position';
import { ETH_VAULT_TOKEN_SYMBOL } from '../consts';

export const EthVaultWithdrawInput = () => {
  const { amount } = useWatch<EthVaultWithdrawFormValues>();
  const { earnethSharesBalance: maxAmount } = useEthVaultPosition();
  const { isWalletConnected } = useDappStatus();
  const { data: preview } = useEthVaultPreviewWithdraw({ shares: amount });

  return (
    <VaultAmountInput
      label="Withdraw amount"
      decimals={getTokenDecimals(ETH_VAULT_TOKEN_SYMBOL)}
      maxAmount={maxAmount}
      testId="withdraw-input"
      tokenSelector={<VaultTokenChip token={ETH_VAULT_TOKEN_SYMBOL} />}
      secondaryValue={
        // the preview has no price without a wallet
        <FormatPrice amount={amount ? preview.usd : 0} fallback="-" />
      }
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={maxAmount}
            symbol={ETH_VAULT_TOKEN_SYMBOL}
            decimals={getTokenDecimals(ETH_VAULT_TOKEN_SYMBOL)}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnEthWithdrawalMax);
      }}
    />
  );
};
