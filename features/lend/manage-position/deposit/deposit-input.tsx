import { useController, useFormContext } from 'react-hook-form';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  useLendMarket,
  useLendMarketReadArgs,
  useLendWallet,
} from 'modules/lend';
import { BALANCE_PADDING, useAA, useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { useTokenMaxAmount } from 'shared/hooks/use-token-max-amount';

import { useLoanUsdAmount } from '../../hooks/use-loan-usd-amount';
import { FormTokenSelect } from '../../components/form-token-select';
import { getLendDepositGasLimit } from './deposit-gas-limit';

import type { PropsWithChildren } from 'react';
import type { LendMarketId } from '../../routing/pages';
import type { LendLoanToken } from '../loan-tokens';
import type { LendDepositFormValues } from './types';

type LendDepositInputProps = PropsWithChildren<{
  marketId: LendMarketId;
  tokens: readonly LendLoanToken[];
}>;

/** the amount and the token to lend; `children` are the rows under the input */
export const LendDepositInput = ({
  marketId,
  tokens,
  children,
}: LendDepositInputProps) => {
  const { control } = useFormContext<LendDepositFormValues>();
  const { field: tokenField } = useController({ control, name: 'token' });
  const { field: amountField } = useController({ control, name: 'amount' });
  const token = tokenField.value;
  const isNative = token === TOKEN_SYMBOLS.eth;

  const { isWalletConnected } = useDappStatus();
  const { isAA, isLoading: isAALoading } = useAA();
  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const { data: wallet, isLoading: isWalletLoading } = useLendWallet(marketId);
  const balance = isNative
    ? wallet?.balances.native
    : wallet?.balances.loanToken;
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    amountField.value ?? undefined,
  );

  // Max stops at the room of the market. Native ETH also keeps the gas cost
  // and a padding, unless the wallet can have the gas paid for it.
  const maxAmount = useTokenMaxAmount({
    balance,
    limit: snapshot?.depositRoom,
    gasLimit: getLendDepositGasLimit(token),
    padding: BALANCE_PADDING,
    isPadded: isNative && !isAA,
    isLoading: isNative && isAALoading,
  });

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Lend"
      symbol={token}
      decimals={readArgs?.market.loanDecimals}
      maxAmount={isWalletConnected ? maxAmount : undefined}
      isMaxLoading={isWalletConnected && isWalletLoading}
      amountInUsd={amountField.value ? usdAmount : 0}
      isUsdLoading={!!amountField.value && isUsdLoading}
      inputTestId="lend-deposit-input"
      tokenSelector={<FormTokenSelect tokens={tokens} />}
    >
      {children}
    </AmountCard>
  );
};
