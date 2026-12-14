import { useFormContext, useWatch } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { getTokenDecimals } from 'utils/token-decimals';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { VaultTokenChip } from 'features/earn/shared/vault-form-ui';

import { useEthVaultPreviewWithdraw } from './hooks/use-preview-withdraw';
import { useEthVaultPosition } from '../hooks/use-position';
import { ETH_VAULT_TOKEN_SYMBOL } from '../consts';

import type { PropsWithChildren } from 'react';
import type { EthVaultWithdrawFormValues } from './form-context/types';

/** the shares to withdraw; `children` are the rows under the input */
export const EthVaultWithdrawInput = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<EthVaultWithdrawFormValues>();
  const amount = useWatch({ control, name: 'amount' });
  const { earnethSharesBalance } = useEthVaultPosition();
  const { isWalletConnected } = useDappStatus();
  const { data: preview, isLoading: isPreviewLoading } =
    useEthVaultPreviewWithdraw({ shares: amount });

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdraw amount"
      symbol={ETH_VAULT_TOKEN_SYMBOL}
      decimals={getTokenDecimals(ETH_VAULT_TOKEN_SYMBOL)}
      maxAmount={isWalletConnected ? earnethSharesBalance : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.earnEthWithdrawalMax}
      // the preview has no price without a wallet
      amountInUsd={amount ? preview.usd : 0}
      isUsdLoading={!!amount && isPreviewLoading}
      inputTestId="withdraw-input"
      tokenSelector={<VaultTokenChip token={ETH_VAULT_TOKEN_SYMBOL} />}
    >
      {children}
    </AmountCard>
  );
};
