import { useMemo } from 'react';

import { useDappStatus } from 'modules/web3';
import { generalErrorTexts } from 'shared/error-texts';

import type { FormStatus } from 'shared/hook-form';

type UseVaultFormStatusArgs = {
  isVaultAvailable: boolean;
  /** why the action is off now, e.g. a pause or a pending request */
  blockedMessage?: string;
};

/**
 * The status of a vault form for its submit. On a wrong chain the vault is
 * not available, but the button asks to switch the chain first.
 */
export const useVaultFormStatus = ({
  isVaultAvailable,
  blockedMessage,
}: UseVaultFormStatusArgs): FormStatus => {
  const { isDappActive } = useDappStatus();
  const disabledReason = isVaultAvailable
    ? blockedMessage
    : generalErrorTexts.form.unavailable();
  return useMemo(
    () => ({ disabledReason, hasWallet: isDappActive }),
    [disabledReason, isDappActive],
  );
};
