import { useState } from 'react';
import { Modal, SegmentedControl, Stack } from '@lidofinance/lido-app-ui';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { CloseFormWithSuccess } from '../components/close-form-with-success';
import { LendSupplyCollateralForm } from './supply/supply-form';
import { LendWithdrawCollateralForm } from './withdraw/withdraw-form';

import type { LendMarketId } from '../routing/pages';

/** the forms of the modal, in the order of its tabs */
const MANAGE_COLLATERAL_TABS = [
  { value: 'supply', label: 'Supply' },
  { value: 'withdraw', label: 'Withdraw' },
] as const;

type ManageCollateralTab = (typeof MANAGE_COLLATERAL_TABS)[number]['value'];

const isManageCollateralTab = (value: string): value is ManageCollateralTab =>
  MANAGE_COLLATERAL_TABS.some((tab) => tab.value === value);

type ManageCollateralModalProps = {
  marketId: LendMarketId;
  isOpen: boolean;
  /** false where the market takes no new collateral, e.g. by region */
  isSupplyAvailable: boolean;
  onClose: () => void;
};

/** the collateral forms of a borrower in a market */
export const ManageCollateralModal = ({
  marketId,
  isOpen,
  isSupplyAvailable,
  onClose,
}: ManageCollateralModalProps) => {
  // A form owns its transaction: closing it or leaving its tab would drop
  // the steps that are not sent yet, so both wait until the transaction ends.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tab, setTab] = useState<ManageCollateralTab>('supply');
  // Every opening starts from the first tab. The closing modal keeps its
  // form on screen until it is gone.
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setTab('supply');
  }
  // a withdrawal stays open where supplying is not
  const shownTab = isSupplyAvailable || isSubmitting ? tab : 'withdraw';

  return (
    <Modal
      dismissible={!isSubmitting}
      withOverlay
      // a transaction in progress keeps the modal
      open={isOpen || isSubmitting}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Manage collateral"
    >
      <TransactionStageModalProvider>
        <CloseFormWithSuccess onClose={onClose} />
        <Stack gap={16}>
          <SegmentedControl
            aria-label="Action"
            style={{ width: '100%' }}
            items={MANAGE_COLLATERAL_TABS.map((item) => ({
              ...item,
              disabled:
                isSubmitting || (item.value === 'supply' && !isSupplyAvailable),
            }))}
            value={shownTab}
            onChange={(value) => {
              if (isManageCollateralTab(value)) setTab(value);
            }}
          />
          {/* the key gives every tab its own form state */}
          <div
            role="tabpanel"
            aria-label={
              MANAGE_COLLATERAL_TABS.find(({ value }) => value === shownTab)
                ?.label
            }
          >
            {shownTab === 'withdraw' ? (
              <LendWithdrawCollateralForm
                key="withdraw"
                marketId={marketId}
                onSubmittingChange={setIsSubmitting}
              />
            ) : (
              <LendSupplyCollateralForm
                key="supply"
                marketId={marketId}
                onSubmittingChange={setIsSubmitting}
              />
            )}
          </div>
        </Stack>
      </TransactionStageModalProvider>
    </Modal>
  );
};
