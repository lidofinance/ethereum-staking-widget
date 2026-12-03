import type { MouseEvent, ReactNode } from 'react';
import styled from 'styled-components';
import {
  MessageBox,
  Spinner,
  Stack,
  VisuallyHidden,
} from '@lidofinance/lido-app-ui';
import { useFormState, type FieldValues, type Path } from 'react-hook-form';

import { errorTexts } from '../error-texts';
import { useRoutedFormStatus } from '../form-routes/use-routed-form';
import { useSubmitError } from '../hook-form';

import { ConnectButton } from './connect-button';
import { useTransactionStageModal } from './transaction-stage-modal';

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
 * A form's submit: "Connect Wallet" / "Switch Network" until the wallet is
 * on the form's chain. The form's part of staking off remotely (its routing's
 * `feature`), or a validation error, disables it: a short reason is its label, a long one a message box
 * above it, in place of any `warning`; fields only turn red. While
 * submitting it spins but stays clickable: a click reopens the run's closed
 * stage modal, never submits again.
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
  const { disabledReason } = useRoutedFormStatus();
  const isFeatureDisabled = !!disabledReason;
  const { reopenTransactionModal } = useTransactionStageModal();
  const message =
    disabledReason ??
    (submitError?.isBlocking ? submitError.message : undefined);
  const isLongMessage = !!message && message.length > BUTTON_ERROR_MAX_LENGTH;
  const errorLabel = isLongMessage ? undefined : message;

  // hack, fix upstream in lido-app-ui
  // `loading` would disable the button: the spinner goes in the icon slot
  const submittingProps = isSubmitting && {
    iconLeft: <Spinner size={20} decorative />,
    'aria-busy': true,
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      // a click, or Enter in a field, must not start a second submit
      event.preventDefault();
      reopenTransactionModal();
    },
  };

  return (
    <Stack gap={12}>
      {/* the reason the submit is blocked, for screen readers */}
      <VisuallyHidden role="status">{message}</VisuallyHidden>
      {isLongMessage ? (
        <MessageBox
          variant="error"
          headline={errorTexts.general.form.notPossible(operationLabel)}
        >
          {message}
        </MessageBox>
      ) : (
        warning && <MessageBox variant="warning">{warning}</MessageBox>
      )}
      <ConnectButton
        {...rest}
        {...submittingProps}
        type="submit"
        chainId={chainId}
        loading={!isSubmitting && isValidating}
        disabled={
          disabled ||
          (!isSubmitting && (isFeatureDisabled || !!submitError?.isBlocking))
        }
      >
        {errorLabel ? <ErrorLabel>{errorLabel}</ErrorLabel> : children}
      </ConnectButton>
    </Stack>
  );
};
