import type { ReactNode } from 'react';
import { MessageBox } from '@lidofinance/lido-app-ui';

import { useVaultFormError } from '../use-vault-form-error';

const UNHANDLED_ERROR_TEXT = 'An error occurred. Please try again later.';

type FormMessageProps = {
  headline: string;
  blockedMessage?: ReactNode;
  // false when the button already explains the state, e.g. a wrong chain
  showErrors: boolean;
};

export const FormMessage = ({
  headline,
  blockedMessage,
  showErrors,
}: FormMessageProps) => {
  const { field: fieldError, isUnhandled } = useVaultFormError();

  if (blockedMessage) {
    return (
      <MessageBox
        variant="warning"
        headline={headline}
        dataTestId={{ root: 'form-message' }}
      >
        {blockedMessage}
      </MessageBox>
    );
  }
  if (!showErrors) return null;
  if (fieldError?.details) {
    return (
      <MessageBox variant="error" dataTestId={{ root: 'form-message' }}>
        {fieldError.details}
      </MessageBox>
    );
  }
  if (isUnhandled) {
    return (
      <MessageBox
        variant="warning"
        headline={headline}
        dataTestId={{ root: 'form-message' }}
      >
        {UNHANDLED_ERROR_TEXT}
      </MessageBox>
    );
  }
  return null;
};
