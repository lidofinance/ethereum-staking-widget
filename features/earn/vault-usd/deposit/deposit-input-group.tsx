import { useWatch } from 'react-hook-form';

import { useDappStatus, useStablecoinBalance } from 'modules/web3';
import { useStableToUsd } from 'shared/hooks/use-stable-to-usd';
import { FormatPrice } from 'shared/formatters/format-price';
import { FormatToken } from 'shared/formatters/format-token';
import { UsdDepositToken } from 'features/earn/vault-usd/types';
import {
  VaultAmountInput,
  VaultTokenSelect,
} from 'features/earn/shared/vault-form-ui';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { getTokenDecimals } from 'utils/token-decimals';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';

import { USD_VAULT_DEPOSIT_TOKENS } from '../consts';
import { asUsdDepositToken } from '../utils';
import { USDDepositFormValues } from './form-context/types';

const trackTokenSelect = (value: string) => {
  const token = value.toLowerCase() as UsdDepositToken;
  switch (token) {
    case TOKENS.usdc:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnUsdSelectTokenUsdc);
      break;
    case TOKENS.usdt:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnUsdSelectTokenUsdt);
      break;
    case TOKENS.usde:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnUsdSelectTokenUsde);
      break;
    default:
      break;
  }
};

const TOKEN_OPTIONS = USD_VAULT_DEPOSIT_TOKENS.map(
  (token) => TOKEN_SYMBOLS[token],
);

export const UsdVaultDepositInputGroup = () => {
  const amount = useWatch<USDDepositFormValues, 'amount'>({ name: 'amount' });
  const tokenSymbol = useWatch<USDDepositFormValues, 'token'>({
    name: 'token',
  });
  const { data: maxAmount } = useStablecoinBalance({
    token: asUsdDepositToken(tokenSymbol),
  });
  const { isWalletConnected } = useDappStatus();
  const decimals = getTokenDecimals(tokenSymbol);
  // all deposit tokens are stablecoins
  const { usdAmount } = useStableToUsd(amount ?? undefined, decimals);

  return (
    <VaultAmountInput
      label="Deposit"
      decimals={decimals}
      maxAmount={maxAmount}
      testId="deposit-input"
      tokenSelector={
        <VaultTokenSelect tokens={TOKEN_OPTIONS} onChange={trackTokenSelect} />
      }
      secondaryValue={<FormatPrice amount={usdAmount} />}
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={maxAmount}
            symbol={tokenSymbol}
            decimals={decimals}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnUsdDepositMax);
      }}
    />
  );
};
