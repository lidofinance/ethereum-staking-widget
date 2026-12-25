import { useEffect, useRef } from 'react';

import { useTransactionStageModal } from 'shared/transaction-stage-modal';

// the open state and the last shown stage of the transaction modal
type TransactionModalChange = Pick<
  ReturnType<typeof useTransactionStageModal>,
  'isOpen' | 'type'
> & { wasOpen: boolean };

/** true when the success screen of a transaction has just been closed */
export const isSuccessScreenClosed = ({
  wasOpen,
  isOpen,
  type,
}: TransactionModalChange): boolean => wasOpen && !isOpen && type === 'success';

type CloseFormWithSuccessProps = {
  /** closes the form modal */
  onClose: () => void;
};

/**
 * Closes the form modal together with the success screen of its transaction.
 * Any other screen, such as an error with a retry, leaves the form open.
 * Goes inside the `TransactionStageModalProvider` of the form.
 */
export const CloseFormWithSuccess = ({
  onClose,
}: CloseFormWithSuccessProps) => {
  const { isOpen, type } = useTransactionStageModal();
  const wasOpen = useRef(isOpen);

  useEffect(() => {
    const change = { wasOpen: wasOpen.current, isOpen, type };
    wasOpen.current = isOpen;
    if (isSuccessScreenClosed(change)) onClose();
  }, [isOpen, type, onClose]);

  return null;
};
