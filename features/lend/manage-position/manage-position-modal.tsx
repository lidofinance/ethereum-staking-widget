import { useState } from 'react';
import { Modal } from '@lidofinance/lido-app-ui';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { LendDepositForm } from './deposit/deposit-form';

import type { LendMarketId } from '../routing/pages';

type ManagePositionModalProps = {
  marketId: LendMarketId;
  isOpen: boolean;
  onClose: () => void;
};

/** the forms of a lender in a market */
export const ManagePositionModal = ({
  marketId,
  isOpen,
  onClose,
}: ManagePositionModalProps) => {
  // The form owns its transaction: closing it would drop the steps that
  // are not sent yet, so it stays open until the transaction ends.
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <Modal
      dismissible={!isSubmitting}
      withOverlay
      open={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Manage position"
    >
      <TransactionStageModalProvider>
        <LendDepositForm
          marketId={marketId}
          onSubmittingChange={setIsSubmitting}
        />
      </TransactionStageModalProvider>
    </Modal>
  );
};
