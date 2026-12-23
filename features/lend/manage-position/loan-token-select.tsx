import { useMemo } from 'react';
import { useController, useFormContext, useFormState } from 'react-hook-form';

import { config } from 'config';
import { TOKEN_SYMBOLS, type Token } from 'consts/tokens';
import {
  TokenSelector,
  type TokenSelectorOption,
} from 'shared/components/token-selector';
import { asToken } from 'utils/as-token';

import type { LendLoanToken } from './loan-tokens';

type LoanTokenFormValues = { amount: bigint | null; token: LendLoanToken };

type LoanTokenSelectProps = { tokens: readonly LendLoanToken[] };

/**
 * The token field of a lender form. A new token resets the amount: the
 * limits of the amount depend on the token.
 */
export const LoanTokenSelect = ({ tokens }: LoanTokenSelectProps) => {
  const { control, setValue, clearErrors } =
    useFormContext<LoanTokenFormValues>();
  const { field } = useController({ control, name: 'token' });
  const { disabled, isSubmitting } = useFormState({ control });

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
    <TokenSelector
      value={{ token: asToken(field.value), chainId: config.defaultChain }}
      options={options}
      label="Available tokens"
      // keep the values of a pending transaction on screen
      disabled={disabled || isSubmitting}
      onChange={(next) => {
        const nextToken = tokens.find(
          (symbol) => symbol === TOKEN_SYMBOLS[next.token as Token],
        );
        if (!nextToken) return;
        setValue('token', nextToken);
        setValue('amount', null);
        clearErrors('amount');
      }}
    />
  );
};
