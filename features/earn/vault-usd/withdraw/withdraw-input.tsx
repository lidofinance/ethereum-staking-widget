import { useWatch } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { TOKENS } from 'consts/tokens';
import { FormatPrice } from 'shared/formatters/format-price';
import { FormatToken } from 'shared/formatters/format-token';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { getTokenDecimals } from 'utils/token-decimals';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import {
  VaultAmountInput,
  VaultTokenChip,
} from 'features/earn/shared/vault-form-ui';

import type { UsdVaultWithdrawFormValues } from './form-context/types';
import { useUsdVaultPreviewWithdraw } from './hooks/use-preview-withdraw';
import { useUsdVaultPosition } from '../hooks/use-position';
import { USD_VAULT_TOKEN_SYMBOL } from '../consts';

export const UsdVaultWithdrawInput = () => {
  const amount = useWatch<UsdVaultWithdrawFormValues, 'amount'>({
    name: 'amount',
  });
  const { earnusdSharesBalance: maxAmount } = useUsdVaultPosition();
  const { isWalletConnected } = useDappStatus();
  // the USD value stays USDC-based for any payout token
  const { data: preview } = useUsdVaultPreviewWithdraw({
    shares: amount,
    token: TOKENS.usdc,
  });

  return (
    <VaultAmountInput
      label="Withdraw amount"
      decimals={getTokenDecimals(USD_VAULT_TOKEN_SYMBOL)}
      maxAmount={maxAmount}
      testId="withdraw-input"
      tokenSelector={<VaultTokenChip token={USD_VAULT_TOKEN_SYMBOL} />}
      secondaryValue={
        // the preview has no price without a wallet
        <FormatPrice amount={amount ? preview.usd : 0} fallback="-" />
      }
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={maxAmount}
            symbol={USD_VAULT_TOKEN_SYMBOL}
            decimals={getTokenDecimals(USD_VAULT_TOKEN_SYMBOL)}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalMax);
      }}
    />
  );
};
