import { FormSubmitButton } from 'shared/hook-form';

import { SecurityNote } from './security-note';
import { SubmitSection } from './styles';

import type { ReactNode } from 'react';

type VaultSubmitButtonProps = {
  /** the label of a ready form, e.g. "Deposit ETH" */
  children: ReactNode;
  /** used in the "Not possible to …" headline */
  action: 'deposit' | 'withdraw';
  /** a note above the button; an error replaces it */
  warning?: ReactNode;
  /** Firelight protects only the current vaults */
  showSecurityNote?: boolean;
};

/** The submit of a vault form. Put the form's FormStatusContext around it. */
export const VaultSubmitButton = ({
  children,
  action,
  warning,
  showSecurityNote = true,
}: VaultSubmitButtonProps) => (
  <SubmitSection>
    <FormSubmitButton<{ amount: bigint | null }>
      errorFields={['amount']}
      operationLabel={action}
      warning={warning}
      data-testid="submit-btn"
    >
      {children}
    </FormSubmitButton>
    {showSecurityNote && <SecurityNote />}
  </SubmitSection>
);
