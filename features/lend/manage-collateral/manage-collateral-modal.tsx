import { useState } from 'react';
import { Modal } from '@lidofinance/lido-app-ui';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { LendSupplyCollateralForm } from './supply/supply-form';

import type { LendMarketId } from '../routing/pages';

type ManageCollateralModalProps = {
  marketId: LendMarketId;
  isOpen: boolean;
  onClose: () => void;
};

/** the collateral forms of a borrower in a market */
export const ManageCollateralModal = ({
  marketId,
  isOpen,
  onClose,
}: ManageCollateralModalProps) => {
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
      title="Manage collateral"
    >
      <TransactionStageModalProvider>
        <LendSupplyCollateralForm
          marketId={marketId}
          onSubmittingChange={setIsSubmitting}
        />
      </TransactionStageModalProvider>
    </Modal>
  );
};
