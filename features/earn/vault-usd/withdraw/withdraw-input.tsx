import { useFormContext, useWatch } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { useStableToUsd } from 'shared/hooks/use-stable-to-usd';
import { AmountCard } from 'shared/components/amount-card';
import { getTokenDecimals } from 'utils/token-decimals';
import { TOKENS } from 'consts/tokens';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { VaultTokenChip } from 'features/earn/shared/vault-form-ui';

import { useUsdVaultPreviewWithdraw } from './hooks/use-preview-withdraw';
import { useUsdVaultPosition } from '../hooks/use-position';
import { USD_VAULT_TOKEN_SYMBOL } from '../consts';

import type { PropsWithChildren } from 'react';
import type { UsdVaultWithdrawFormValues } from './form-context/types';

/** the shares to withdraw; `children` are the rows under the input */
export const UsdVaultWithdrawInput = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<UsdVaultWithdrawFormValues>();
  const amount = useWatch({ control, name: 'amount' });
  const { earnusdSharesBalance } = useUsdVaultPosition();
  const { isWalletConnected } = useDappStatus();
  // the USD value stays USDC-based for any payout token
  const { data: preview, isLoading: isPreviewLoading } =
    useUsdVaultPreviewWithdraw({ shares: amount, token: TOKENS.usdc });
  // USDC is 1:1 to USD
  const { usdAmount } = useStableToUsd(
    preview.assets,
    getTokenDecimals(TOKENS.usdc),
  );
  // the preview has no assets without a wallet
  const assetsInUsd = preview.assets === undefined ? undefined : usdAmount;

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdraw amount"
      symbol={USD_VAULT_TOKEN_SYMBOL}
      decimals={getTokenDecimals(USD_VAULT_TOKEN_SYMBOL)}
      maxAmount={isWalletConnected ? earnusdSharesBalance : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalMax}
      amountInUsd={amount ? assetsInUsd : 0}
      isUsdLoading={!!amount && isPreviewLoading}
      inputTestId="withdraw-input"
      tokenSelector={<VaultTokenChip token={USD_VAULT_TOKEN_SYMBOL} />}
    >
      {children}
    </AmountCard>
  );
};
