import { MessageBox, Stack, VisuallyHidden } from '@lidofinance/lido-app-ui';
import { useFormState, type FieldValues, type Path } from 'react-hook-form';
import styled from 'styled-components';

import { generalErrorTexts } from 'shared/error-texts';
import { ConnectButton } from 'shared/wallet';
import { useTransactionStageModal } from 'shared/transaction-stage-modal';

import { useFormStatus } from './form-status';
import { useSubmitError } from './use-submit-error';

import type { MouseEvent, ReactNode } from 'react';

// a longer error goes in a message box above the button, its label stays
const BUTTON_ERROR_MAX_LENGTH = 36;

const ErrorLabel = styled.span`
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
`;

type FormSubmitButtonProps<T extends FieldValues> = {
  /** every field the resolver reports on, in the order they matter */
  errorFields: readonly Path<T>[];
  /** the chain the form sends on, when it is not the dapp chain */
  chainId?: number;
  /** what the form does, for "Not possible to …", e.g. "stake" */
  operationLabel: string;
  /** a note above the button, e.g. how the action will go; a long error replaces it */
  warning?: ReactNode;
  'data-testid'?: string;
  children: ReactNode;
};

/**
 * A form's submit: "Connect wallet" / "Switch to <chain>" until the wallet is
 * on the form's chain; without a wallet it says nothing else. A blocked form
 * (switched off, unavailable) or a validation error disables it: a short
 * reason is its label, a long one a message box above it, in place of any
 * `warning`; fields only turn red. A running check of the form holds it and
 * spins. While submitting it spins but stays
 * clickable: a click reopens the run's closed stage modal, never submits again.
 */
export const FormSubmitButton = <T extends FieldValues>({
  errorFields,
  chainId,
  operationLabel,
  warning,
  children,
  ...rest
}: FormSubmitButtonProps<T>) => {
  const { isValidating, isSubmitting, disabled } = useFormState<T>();
  const submitError = useSubmitError<T>(errorFields);
  const { disabledReason, isChecking = false, hasWallet } = useFormStatus();
  const isBlocked = !!disabledReason;
  const { reopenTransactionModal } = useTransactionStageModal();
  // without a wallet the button asks to connect, nothing more
  const message = hasWallet
    ? (disabledReason ??
      (submitError?.isBlocking ? submitError.message : undefined))
    : undefined;
  const isBoxed = !!message && message.length > BUTTON_ERROR_MAX_LENGTH;
  const errorLabel = isBoxed ? undefined : message;

  // a click, or Enter in a field, must not start a second submit
  const reopenOnClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    reopenTransactionModal();
  };

  return (
    <Stack gap={12}>
      {/* the reason the submit is blocked, for screen readers */}
      <VisuallyHidden data-testid="submitStatus" role="status">
        {message}
      </VisuallyHidden>
      {isBoxed ? (
        <MessageBox
          variant="error"
          headline={generalErrorTexts.form.notPossible(operationLabel)}
        >
          {message}
        </MessageBox>
      ) : (
        warning && <MessageBox variant="warning">{warning}</MessageBox>
      )}
      <ConnectButton
        {...rest}
        type="submit"
        chainId={chainId}
        loading={isSubmitting || isValidating || isChecking}
        disableOnLoading={!isSubmitting}
        onClick={isSubmitting ? reopenOnClick : undefined}
        disabled={
          disabled ||
          (!isSubmitting && (isBlocked || !!submitError?.isBlocking))
        }
      >
        {errorLabel ? <ErrorLabel>{errorLabel}</ErrorLabel> : children}
      </ConnectButton>
    </Stack>
  );
};
