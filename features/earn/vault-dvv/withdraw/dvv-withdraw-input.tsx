import { useFormContext } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { VaultTokenChip } from 'features/earn/shared/vault-form-ui';

import { useDVVPosition } from '../hooks/use-dvv-position';

import type { PropsWithChildren } from 'react';
import type { DVVWithdrawalFormValues } from './types';

/** the shares to withdraw; `children` are the rows under the input */
export const DVVWithdrawInput = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<DVVWithdrawalFormValues>();
  const { isWalletConnected } = useDappStatus();
  const { sharesBalance } = useDVVPosition();

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdraw amount"
      symbol={TOKEN_SYMBOLS.dvsteth}
      maxAmount={isWalletConnected ? sharesBalance : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.dvvWithdrawInputMaxClick}
      showUsd={false}
      inputTestId="withdraw-input"
      tokenSelector={<VaultTokenChip token={TOKEN_SYMBOLS.dvsteth} />}
    >
      {children}
    </AmountCard>
  );
};
