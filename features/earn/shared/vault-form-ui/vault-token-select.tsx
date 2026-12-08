import { useMemo } from 'react';
import { useController, useFormContext, useFormState } from 'react-hook-form';
import { TokenSelector, type SelectOption } from '@lidofinance/lido-app-ui';

import type { TokenSymbol } from 'consts/tokens';

import { VaultTokenIcon } from './vault-token-icon';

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

  const options = useMemo<SelectOption[]>(
    () =>
      tokens.map((token) => ({
        value: token,
        label: token,
        icon: <VaultTokenIcon token={token} />,
        dataTestId: { root: token },
      })),
    [tokens],
  );

  return (
    <TokenSelector
      ref={field.ref}
      // the small chip of the RichInput design
      size="small"
      value={field.value}
      options={options}
      // keep the values of a pending transaction on screen
      disabled={disabled || isSubmitting || field.disabled}
      listLabel="Available tokens"
      dataTestId={{ trigger: 'drop-down' }}
      onChange={(value) => {
        const token = value as TokenSymbol;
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
  <TokenSelector
    single
    size="small"
    value={token}
    options={[
      { value: token, label: token, icon: <VaultTokenIcon token={token} /> },
    ]}
  />
);
