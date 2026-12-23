import { useMemo } from 'react';
import { useController, useFormContext, useFormState } from 'react-hook-form';
import { Typography } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { TOKEN_SYMBOLS, type TokenSymbol } from 'consts/tokens';
import {
  TokenSelector,
  type TokenSelectorOption,
} from 'shared/components/token-selector';
import { asToken } from 'utils/as-token';

type TokenFormValues = { amount: bigint | null; token: string };

type FormTokenSelectProps = { tokens: readonly string[] };

const KNOWN_SYMBOLS: readonly string[] = Object.values(TOKEN_SYMBOLS);

/**
 * The token field of a Lend form. A new token resets the amount: the limits
 * of the amount depend on the token. A token the app has no icon for is
 * shown as its symbol.
 */
export const FormTokenSelect = ({ tokens }: FormTokenSelectProps) => {
  const { control, setValue, clearErrors } = useFormContext<TokenFormValues>();
  const { field } = useController({ control, name: 'token' });
  const { disabled, isSubmitting } = useFormState({ control });

  const options = useMemo(
    () =>
      tokens
        .filter((symbol) => KNOWN_SYMBOLS.includes(symbol))
        .map((symbol): TokenSelectorOption => ({
          token: asToken(symbol as TokenSymbol),
          tokenLabel: symbol,
          chainId: config.defaultChain,
        })),
    [tokens],
  );

  if (options.length !== tokens.length) {
    return (
      <Typography as="span" variant="body" weight="medium">
        {field.value}
      </Typography>
    );
  }

  return (
    <TokenSelector
      value={{
        token: asToken(field.value as TokenSymbol),
        chainId: config.defaultChain,
      }}
      options={options}
      label="Available tokens"
      // keep the values of a pending transaction on screen
      disabled={disabled || isSubmitting}
      onChange={(next) => {
        const nextToken = tokens.find(
          (symbol) => asToken(symbol as TokenSymbol) === next.token,
        );
        if (!nextToken) return;
        setValue('token', nextToken);
        setValue('amount', null);
        clearErrors('amount');
      }}
    />
  );
};
