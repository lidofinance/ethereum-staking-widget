import { useFormContext } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { VaultTokenChip } from 'features/earn/shared/vault-form-ui';

import { STG_TOKEN_SYMBOL } from '../consts';
import { useSTGPosition } from '../hooks/use-stg-position';

import type { PropsWithChildren } from 'react';
import type { STGWithdrawFormValues } from './types';

/** the shares to withdraw; `children` are the rows under the input */
export const STGWithdrawInput = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<STGWithdrawFormValues>();
  const { strethSharesBalance } = useSTGPosition();
  const { isWalletConnected } = useDappStatus();

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdraw amount"
      symbol={STG_TOKEN_SYMBOL}
      maxAmount={isWalletConnected ? strethSharesBalance : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalMax}
      showUsd={false}
      inputTestId="withdraw-input"
      tokenSelector={<VaultTokenChip token={STG_TOKEN_SYMBOL} />}
    >
      {children}
    </AmountCard>
  );
};
