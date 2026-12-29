import { Button, Stack } from '@lidofinance/lido-app-ui';

import type { ModalDispatchers, TransactionModalContent } from './types';

type ConfirmInModalArgs = Omit<TransactionModalContent, 'extra'> & {
  confirmLabel: string;
  /**
   * shown as loading once confirmed, until the flow's first stage: the
   * question must not stay up (its Cancel would hide a flow that goes on)
   */
  confirmed: TransactionModalContent;
};

/**
 * Asks the user to go on, with Cancel and `confirmLabel`: true once
 * confirmed, false on Cancel or close.
 */
export const confirmInModal = async (
  { dispatchTransactionModal, dispatchAsyncModal }: ModalDispatchers,
  { confirmLabel, confirmed, ...content }: ConfirmInModalArgs,
) => {
  const answer = await dispatchAsyncModal<true>({
    ...content,
    extraButton: (resolve) => (
      <Stack direction="row" gap={12}>
        <Button
          variant="outline"
          fullWidth
          onClick={() => dispatchTransactionModal({ type: 'close' })}
          dataTestId={{ root: 'txPromptCancelBtn' }}
        >
          Cancel
        </Button>
        <Button
          fullWidth
          onClick={() => resolve(true)}
          dataTestId={{ root: 'txPromptConfirmBtn' }}
        >
          {confirmLabel}
        </Button>
      </Stack>
    ),
  });
  if (answer === null) return false;
  dispatchTransactionModal({ type: 'loading', ...confirmed });
  return true;
};
