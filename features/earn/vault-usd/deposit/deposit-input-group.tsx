import { useFormContext, useWatch } from 'react-hook-form';

import { useDappStatus, useStablecoinBalance } from 'modules/web3';
import { useStableToUsd } from 'shared/hooks/use-stable-to-usd';
import { AmountCard } from 'shared/components/amount-card';
import { VaultTokenSelect } from 'features/earn/shared/vault-form-ui';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { getTokenDecimals } from 'utils/token-decimals';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';

import { USD_VAULT_DEPOSIT_TOKENS } from '../consts';
import { asUsdDepositToken } from '../utils';

import type { PropsWithChildren } from 'react';
import type { UsdDepositToken } from '../types';
import type { USDDepositFormValues } from './form-context/types';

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

/** the amount and token to deposit; `children` are the rows under the input */
export const UsdVaultDepositInputGroup = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<USDDepositFormValues>();
  const [amount, tokenSymbol] = useWatch({
    control,
    name: ['amount', 'token'],
  });
  const { data: balance } = useStablecoinBalance({
    token: asUsdDepositToken(tokenSymbol),
  });
  const { isWalletConnected } = useDappStatus();
  const decimals = getTokenDecimals(tokenSymbol);
  // all deposit tokens are stablecoins
  const { usdAmount } = useStableToUsd(amount ?? undefined, decimals);

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Deposit"
      symbol={tokenSymbol}
      decimals={decimals}
      maxAmount={isWalletConnected ? balance : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.earnUsdDepositMax}
      amountInUsd={usdAmount}
      inputTestId="deposit-input"
      tokenSelector={
        <VaultTokenSelect tokens={TOKEN_OPTIONS} onChange={trackTokenSelect} />
      }
    >
      {children}
    </AmountCard>
  );
};
