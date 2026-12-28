import { useState } from 'react';
import { Modal } from '@lidofinance/lido-app-ui';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { CloseFormWithSuccess } from '../components/close-form-with-success';
import { LendRepayForm } from './repay-form';

import type { LendMarketId } from '../routing/pages';

type RepayModalProps = {
  marketId: LendMarketId;
  isOpen: boolean;
  onClose: () => void;
};

/** the repay of a borrower in a market */
export const RepayModal = ({ marketId, isOpen, onClose }: RepayModalProps) => {
  // The form owns its transaction: closing it would drop the steps that
  // are not sent yet, so it stays open until the transaction ends.
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <Modal
      dismissible={!isSubmitting}
      withOverlay
      // a transaction in progress keeps the modal
      open={isOpen || isSubmitting}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Repay"
      data-testid="lend-repay-modal"
    >
      <TransactionStageModalProvider>
        <CloseFormWithSuccess onClose={onClose} />
        <LendRepayForm
          marketId={marketId}
          onSubmittingChange={setIsSubmitting}
        />
      </TransactionStageModalProvider>
    </Modal>
  );
};
