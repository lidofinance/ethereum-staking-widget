import { type MouseEvent, type ReactNode } from 'react';
import { useFormContext, useFormState } from 'react-hook-form';
import styled from 'styled-components';
import { RichInput } from '@lidofinance/lido-app-ui';

import { useAmountField } from 'shared/hook-form';

import { useVaultFormError } from './use-vault-form-error';

// RichInput keeps the balance gray on error, the design makes it red
const ErrorBalance = styled.span`
  color: var(--lido-app-ui-color-text-error);
`;

type VaultAmountInputProps = {
  label: ReactNode;
  decimals: number;
  maxAmount?: bigint;
  /** the wallet balance line, bottom right */
  balance?: ReactNode;
  /** the fiat value, bottom left */
  secondaryValue?: ReactNode;
  tokenSelector: ReactNode;
  onMaxClick?: () => void;
  fieldName?: string;
  testId: string;
};

/**
 * The amount of a vault form. The form re-checks it when its data changes,
 * see useRevalidateAmount.
 */
export const VaultAmountInput = ({
  label,
  decimals,
  maxAmount,
  balance,
  secondaryValue,
  tokenSelector,
  onMaxClick,
  fieldName = 'amount',
  testId,
}: VaultAmountInputProps) => {
  const { control } = useFormContext<Record<string, bigint | null>>();
  const { isSubmitting } = useFormState();
  const { inputProps, setAmount } = useAmountField({
    control,
    name: fieldName,
    decimals,
  });
  const { field: fieldError } = useVaultFormError(fieldName);

  const handleMaxClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (maxAmount == null) return;
    setAmount(maxAmount);
    onMaxClick?.();
  };

  return (
    <RichInput
      {...inputProps}
      label={label}
      placeholder="0"
      autoComplete="off"
      // keep the values of a pending transaction on screen
      disabled={isSubmitting}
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
