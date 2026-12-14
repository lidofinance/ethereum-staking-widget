import { useFormContext } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { VaultTokenChip } from 'features/earn/shared/vault-form-ui';

import { useGGVPosition } from '../hooks/use-ggv-position';
import { GGV_TOKEN_SYMBOL } from '../consts';

import type { PropsWithChildren } from 'react';
import type { GGVWithdrawalFormValues } from './types';

/** the shares to withdraw; `children` are the rows under the input */
export const GGVWithdrawInput = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<GGVWithdrawalFormValues>();
  const { isWalletConnected } = useDappStatus();
  const { data } = useGGVPosition();

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdraw amount"
      symbol={GGV_TOKEN_SYMBOL}
      maxAmount={isWalletConnected ? data?.sharesBalance : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.ggvWithdrawInputMaxClick}
      showUsd={false}
      inputTestId="withdraw-input"
      tokenSelector={<VaultTokenChip token={GGV_TOKEN_SYMBOL} />}
    >
      {children}
    </AmountCard>
  );
};
