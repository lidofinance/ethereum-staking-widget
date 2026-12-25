import { useState } from 'react';
import { Modal, Spinner, Stack } from '@lidofinance/lido-app-ui';

import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';
import { useLendPosition } from 'modules/lend';
import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { CloseFormWithSuccess } from '../components/close-form-with-success';
import { LoadError } from '../components/load-status';
import { isLendMarketTracked } from '../consts';
import {
  BorrowEducation,
  CollateralWithdrawalEducation,
} from './borrow-education';
import { LendBorrowForm } from './borrow-form';
import { getBorrowView, type BorrowStep, type BorrowView } from './borrow-step';

import type { LendMarketId } from '../routing/pages';

const VIEW_TITLES: Record<BorrowView, string> = {
  education: 'How borrowing works',
  withdrawalEducation: 'Collateral withdrawal',
  borrow: 'Borrow',
  loading: 'Borrow',
  error: 'Borrow',
};

type BorrowModalProps = {
  marketId: LendMarketId;
  isOpen: boolean;
  onClose: () => void;
  /** leaves the modal for the form that supplies collateral */
  onSupplyCollateral: () => void;
};

/**
 * The loan of a borrower in a market. An account without matured collateral
 * first sees how borrowing works and is taken to supply collateral.
 */
export const BorrowModal = ({
  marketId,
  isOpen,
  onClose,
  onSupplyCollateral,
}: BorrowModalProps) => {
  // The form owns its transaction: closing it would drop the steps that
  // are not sent yet, so it stays open until the transaction ends.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: position, error, refetch } = useLendPosition(marketId);

  const [chosenStep, setChosenStep] = useState<BorrowStep>();
  const view = getBorrowView({
    chosenStep,
    isPositionRead: !!position,
    hasPositionError: !!error,
    // no collateral at all has no active part, whatever else is not known
    activeCollateral:
      position?.buckets?.active ??
      (position?.collateral === 0n ? 0n : undefined),
  });
  // Kept once the form is shown: a later poll must not swap a form with a
  // transaction in progress for the first screen.
  if (chosenStep === undefined && view === 'borrow') setChosenStep('borrow');
  // every opening decides again, but not under a transaction in progress
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen && !isSubmitting) setChosenStep(undefined);
  }
  const trackStep = (event: MATOMO_LEND_EVENTS_TYPES) => {
    if (isLendMarketTracked(marketId)) trackMatomoEvent(event);
  };

  return (
    <Modal
      dismissible={!isSubmitting}
      withOverlay
      // a transaction in progress keeps the modal
      open={isOpen || isSubmitting}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={VIEW_TITLES[view]}
      data-testid="lend-borrow-modal"
    >
      <TransactionStageModalProvider>
        <CloseFormWithSuccess onClose={onClose} />
        {view === 'loading' ? (
          <Stack
            align="center"
            justify="center"
            role="status"
            aria-label="Loading"
          >
            <Spinner size="md" decorative />
          </Stack>
        ) : view === 'error' ? (
          <LoadError onRetry={() => void refetch()} />
        ) : view === 'education' ? (
          <BorrowEducation
            onContinue={() => {
              trackStep(MATOMO_LEND_EVENTS_TYPES.lendEthBorrowEducationStep1);
              setChosenStep('withdrawalEducation');
            }}
          />
        ) : view === 'withdrawalEducation' ? (
          <CollateralWithdrawalEducation
            onContinue={() => {
              trackStep(MATOMO_LEND_EVENTS_TYPES.lendEthBorrowEducationStep2);
              onSupplyCollateral();
            }}
          />
        ) : (
          <LendBorrowForm
            marketId={marketId}
            onSubmittingChange={setIsSubmitting}
            onSupplyCollateral={onSupplyCollateral}
          />
        )}
      </TransactionStageModalProvider>
    </Modal>
  );
};
