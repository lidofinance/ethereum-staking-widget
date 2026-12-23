import { useMemo, type PropsWithChildren } from 'react';
import { useController, useFormContext, useFormState } from 'react-hook-form';

import { config } from 'config';
import { TOKEN_SYMBOLS, type Token } from 'consts/tokens';
import {
  useLendMarket,
  useLendMarketReadArgs,
  useLendWallet,
} from 'modules/lend';
import { BALANCE_PADDING, useAA, useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import {
  TokenSelector,
  type TokenSelectorOption,
} from 'shared/components/token-selector';
import { useTokenMaxAmount } from 'shared/hooks/use-token-max-amount';
import { asToken } from 'utils/as-token';

import { useLoanUsdAmount } from '../../hooks/use-loan-usd-amount';
import { getLendDepositGasLimit } from './deposit-gas-limit';

import type { LendMarketId } from '../../routing/pages';
import type { LendDepositToken } from './deposit-tokens';
import type { LendDepositFormValues } from './types';

type LendDepositInputProps = PropsWithChildren<{
  marketId: LendMarketId;
  tokens: readonly LendDepositToken[];
}>;

/** the amount and the token to lend; `children` are the rows under the input */
export const LendDepositInput = ({
  marketId,
  tokens,
  children,
}: LendDepositInputProps) => {
  const { control, setValue, clearErrors } =
    useFormContext<LendDepositFormValues>();
  const { field: tokenField } = useController({ control, name: 'token' });
  const { field: amountField } = useController({ control, name: 'amount' });
  const { disabled, isSubmitting } = useFormState({ control });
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

  const options = useMemo(
    () =>
      tokens.map((symbol): TokenSelectorOption => ({
        token: asToken(symbol),
        tokenLabel: symbol,
        chainId: config.defaultChain,
      })),
    [tokens],
  );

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
      tokenSelector={
        <TokenSelector
          value={{ token: asToken(token), chainId: config.defaultChain }}
          options={options}
          label="Available tokens"
          // keep the values of a pending transaction on screen
          disabled={disabled || isSubmitting}
          onChange={(next) => {
            const nextToken = TOKEN_SYMBOLS[next.token as Token];
            if (!tokens.some((symbol) => symbol === nextToken)) return;
            setValue('token', nextToken as LendDepositToken);
            setValue('amount', null);
            clearErrors('amount');
          }}
        />
      }
    >
      {children}
    </AmountCard>
  );
};
