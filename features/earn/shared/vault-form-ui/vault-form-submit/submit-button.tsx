import type { ReactNode } from 'react';
import { useFormState, useWatch } from 'react-hook-form';
import { Button } from '@lidofinance/lido-app-ui';

import { useVaultFormError } from '../use-vault-form-error';
import { TooltipAnchor } from './styles';

type SubmitButtonProps = {
  children: ReactNode;
  isBlocked: boolean;
  isVaultAvailable: boolean;
  lockedTooltip?: ReactNode;
};

export const SubmitButton = ({
  children,
  isBlocked,
  isVaultAvailable,
  lockedTooltip,
}: SubmitButtonProps) => {
  const { isSubmitting, isValidating } = useFormState();
  const amount = useWatch({ name: 'amount' }) as bigint | null | undefined;
  const { field: fieldError } = useVaultFormError();

  // the wrong chain usually makes the vault unavailable
  if (!isBlocked && !isVaultAvailable) {
    return (
      <Button size="big" fullWidth disabled dataTestId={{ root: 'submit-btn' }}>
        Switch to Ethereum Mainnet
      </Button>
    );
  }

  if (!isBlocked && lockedTooltip) {
    return (
      // a disabled button gets no pointer events, the wrapper takes them
      <TooltipAnchor content={lockedTooltip} position="bottom">
        <Button
          size="big"
          fullWidth
          disabled
          dataTestId={{ root: 'submit-btn' }}
        >
          {children}
        </Button>
      </TooltipAnchor>
    );
  }

  const isEmpty = !amount;
  let label = children;
  if (!isBlocked && isEmpty) label = 'Enter amount';
  else if (!isBlocked && fieldError) label = fieldError.message;

  // An unhandled error keeps the button on: a new submit checks again
  return (
    <Button
      type="submit"
      size="big"
      fullWidth
      loading={isSubmitting || isValidating}
      disabled={isBlocked || isEmpty || !!fieldError}
      dataTestId={{ root: 'submit-btn' }}
    >
      {label}
    </Button>
  );
};
