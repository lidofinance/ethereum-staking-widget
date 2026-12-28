import { useMemo } from 'react';
import { useController, useFormContext, useFormState } from 'react-hook-form';

import {
  TokenChip,
  TokenSelector,
  type TokenSelectorOption,
} from 'shared/components/token-selector';
import { CHAINS } from 'consts/chains';
import { TOKEN_SYMBOLS, type Token, type TokenSymbol } from 'consts/tokens';
import { asToken } from 'utils/as-token';

type VaultTokenSelectProps = {
  tokens: readonly TokenSymbol[];
  onChange?: (token: TokenSymbol) => void;
};

// The token field of a deposit form. A new token resets the amount,
// because the tokens have different decimals.
export const VaultTokenSelect = ({
  tokens,
  onChange,
}: VaultTokenSelectProps) => {
  const { field } = useController<Record<string, TokenSymbol>>({
    name: 'token',
  });
  const { setValue, clearErrors } = useFormContext();
  const { defaultValues, disabled, isSubmitting } = useFormState();

  // the vaults are on Ethereum only
  const options = useMemo(
    () =>
      tokens.map((symbol): TokenSelectorOption => ({
        token: asToken(symbol),
        tokenLabel: symbol,
        chainId: CHAINS.Mainnet,
      })),
    [tokens],
  );

  return (
    <TokenSelector
      value={{ token: asToken(field.value), chainId: CHAINS.Mainnet }}
      options={options}
      label="Available tokens"
      // keep the values of a pending transaction on screen
      disabled={disabled || isSubmitting || field.disabled}
      onChange={(next) => {
        const token = TOKEN_SYMBOLS[next.token as Token];
        setValue('token', token, { shouldDirty: false, shouldTouch: false });
        setValue('amount', defaultValues?.amount ?? null, {
          shouldDirty: false,
          shouldTouch: false,
        });
        clearErrors('amount');
        onChange?.(token);
      }}
    />
  );
};

type VaultTokenChipProps = {
  token: TokenSymbol;
};

// A static token chip for the withdraw input: there is one token only
export const VaultTokenChip = ({ token }: VaultTokenChipProps) => (
  <TokenChip value={{ token: asToken(token), chainId: CHAINS.Mainnet }} />
);
