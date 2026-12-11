import type { ReactNode } from 'react';
import { useFormState } from 'react-hook-form';

import { useDappStatus } from 'modules/web3';

import { ConnectButton } from './connect-button';
import { FormMessage } from './form-message';
import { SecurityNote } from './security-note';
import { SubmitButton } from './submit-button';
import { SubmitSection } from './styles';

type VaultFormSubmitProps = {
  // the label of a ready form, e.g. "Deposit ETH"
  children: ReactNode;
  // used in the "Not possible to …" headline
  action: 'deposit' | 'withdraw';
  isVaultAvailable: boolean;
  // the vault paused the action
  disabled?: boolean;
  // why the action is not possible now, e.g. a pause; disables the button
  blockedMessage?: ReactNode;
  // explains why the button is disabled, e.g. a pending request in this token
  lockedTooltip?: ReactNode;
  // Firelight protects only the current vaults
  showSecurityNote?: boolean;
};

export const VaultFormSubmit = ({
  children,
  action,
  isVaultAvailable,
  disabled,
  blockedMessage,
  lockedTooltip,
  showSecurityNote = true,
}: VaultFormSubmitProps) => {
  const { isDappActive, isSupportedChain, isWalletConnected } = useDappStatus();
  const { disabled: isFormDisabled } = useFormState();

  const isBlocked =
    !!blockedMessage ||
    !!disabled ||
    isFormDisabled ||
    !isSupportedChain ||
    !isDappActive;

  return (
    <SubmitSection>
      {isWalletConnected ? (
        <>
          <FormMessage
            headline={`Not possible to ${action}`}
            blockedMessage={blockedMessage}
            showErrors={!isBlocked && isVaultAvailable && !lockedTooltip}
          />
          <SubmitButton
            isBlocked={isBlocked}
            isVaultAvailable={isVaultAvailable}
            lockedTooltip={lockedTooltip}
          >
            {children}
          </SubmitButton>
        </>
      ) : (
        <ConnectButton />
      )}
      {showSecurityNote && <SecurityNote />}
    </SubmitSection>
  );
};
