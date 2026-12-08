import {
  useEffect,
  useState,
  type ChangeEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useController, useFormContext, useFormState } from 'react-hook-form';
import styled from 'styled-components';
import { formatUnits, maxUint256, parseUnits } from 'viem';
import { RichInput } from '@lidofinance/lido-app-ui';

import { minBN } from 'utils/bn';

import { useVaultFormError } from './use-vault-form-error';

// RichInput keeps the balance gray on error, the design makes it red
const ErrorBalance = styled.span`
  color: var(--lido-app-ui-color-text-error);
`;

export const parseAmount = (text: string, decimals: number): bigint | null => {
  // "." alone or ".5" are valid while typing
  const normalized = text.startsWith('.') ? `0${text}` : text;
  try {
    const value = parseUnits(normalized, decimals);
    return minBN(value, maxUint256);
  } catch {
    return null;
  }
};

// A string, because a new limits array in each render must not start a check
export const getRevalidationKey = (
  maxAmount: bigint | undefined,
  limits: readonly (bigint | null | undefined)[] = [],
): string => [maxAmount, ...limits].join(',');

type VaultAmountInputProps = {
  label: ReactNode;
  decimals: number;
  maxAmount?: bigint;
  // Other limits that the resolver checks, e.g. the vault capacity.
  // The amount is checked again when one of them changes.
  limits?: readonly (bigint | null | undefined)[];
  // the wallet balance line, bottom right
  balance?: ReactNode;
  // the fiat value, bottom left
  secondaryValue?: ReactNode;
  tokenSelector: ReactNode;
  onMaxClick?: () => void;
  fieldName?: string;
  testId: string;
};

export const VaultAmountInput = ({
  label,
  decimals,
  maxAmount,
  limits,
  balance,
  secondaryValue,
  tokenSelector,
  onMaxClick,
  fieldName = 'amount',
  testId,
}: VaultAmountInputProps) => {
  const { field } = useController<Record<string, bigint | null>>({
    name: fieldName,
  });
  const { trigger } = useFormContext();
  const { disabled, isSubmitting } = useFormState();
  const { field: fieldError } = useVaultFormError(fieldName);
  const [text, setText] = useState(() =>
    field.value == null ? '' : formatUnits(field.value, decimals),
  );

  // Max and the reset after a token change set the value from outside.
  // Keep the typed text if it has the same value, e.g. "0.100".
  useEffect(() => {
    if (field.value == null) {
      setText((current) =>
        parseAmount(current, decimals) == null ? current : '',
      );
      return;
    }
    const value = field.value;
    setText((current) =>
      parseAmount(current, decimals) === value
        ? current
        : formatUnits(value, decimals),
    );
  }, [field.value, decimals]);

  // A new balance or limit can make the last error wrong, and the error disables
  // the submit button. Check the amount again when one of them changes.
  // The form context must give the new values in this render, see useCurrentValueAwaiter.
  const revalidationKey = getRevalidationKey(maxAmount, limits);
  const hasAmount = field.value != null;
  useEffect(() => {
    if (hasAmount && !isSubmitting) void trigger(fieldName);
    // the amount and the submit state must not start a new check
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revalidationKey, fieldName, trigger]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setText(next);
    field.onChange(next === '' ? null : parseAmount(next, decimals));
  };

  const handleMaxClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (maxAmount == null) return;
    field.onChange(maxAmount);
    onMaxClick?.();
  };

  return (
    <RichInput
      ref={field.ref}
      name={field.name}
      value={text}
      onChange={handleChange}
      onBlur={field.onBlur}
      label={label}
      placeholder="0"
      inputMode="decimal"
      autoComplete="off"
      decimals={decimals}
      // keep the values of a pending transaction on screen
      disabled={disabled || isSubmitting || field.disabled}
      tokenSelector={tokenSelector}
      secondaryValue={secondaryValue}
      balance={
        fieldError?.isBalance && balance != null ? (
          <ErrorBalance>{balance}</ErrorBalance>
        ) : (
          balance
        )
      }
      showMaxButton={balance != null}
      maxDisabled={!maxAmount}
      onMaxClick={handleMaxClick}
      // the message is on the submit button, the card only turns red
      error={!!fieldError}
      dataTestId={{ input: testId, maxButton: 'maxBtn' }}
    />
  );
};
