import { useState } from 'react';
import { Modal, SegmentedControl, Stack } from '@lidofinance/lido-app-ui';

import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { CloseFormWithSuccess } from '../components/close-form-with-success';
import { LendDepositForm } from './deposit/deposit-form';
import { LendWithdrawForm } from './withdraw/withdraw-form';

import type { LendMarketId } from '../routing/pages';

/** the forms of the modal, in the order of its tabs */
const MANAGE_POSITION_TABS = [
  { value: 'lend', label: 'Lend' },
  { value: 'withdraw', label: 'Withdraw' },
] as const;

export type ManagePositionTab = (typeof MANAGE_POSITION_TABS)[number]['value'];

const TAB_LABELS: Record<ManagePositionTab, string> = {
  lend: 'Lend',
  withdraw: 'Withdraw',
};

const isManagePositionTab = (value: string): value is ManagePositionTab =>
  MANAGE_POSITION_TABS.some((tab) => tab.value === value);

type ManagePositionModalProps = {
  marketId: LendMarketId;
  /** the form the modal shows; none while it is closed */
  tab: ManagePositionTab | undefined;
  onTabChange: (tab: ManagePositionTab) => void;
  /** false where the market takes no new deposits, e.g. by region */
  isLendAvailable: boolean;
  onClose: () => void;
};

/** the forms of a lender in a market */
export const ManagePositionModal = ({
  marketId,
  tab,
  onTabChange,
  isLendAvailable,
  onClose,
}: ManagePositionModalProps) => {
  // A form owns its transaction: closing it or leaving its tab would drop
  // the steps that are not sent yet, so both wait until the transaction ends.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // the closed modal keeps its last form on screen until it is gone
  const [lastTab, setLastTab] = useState<ManagePositionTab>('lend');
  if (tab && tab !== lastTab) setLastTab(tab);
  // a withdrawal stays open where lending is not
  const shownTab =
    isLendAvailable || isSubmitting ? (tab ?? lastTab) : 'withdraw';

  return (
    <Modal
      dismissible={!isSubmitting}
      withOverlay
      open={tab !== undefined}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Manage position"
    >
      <TransactionStageModalProvider>
        <CloseFormWithSuccess onClose={onClose} />
        <Stack gap={16}>
          <SegmentedControl
            aria-label="Action"
            style={{ width: '100%' }}
            items={MANAGE_POSITION_TABS.map((item) => ({
              ...item,
              disabled:
                isSubmitting || (item.value === 'lend' && !isLendAvailable),
            }))}
            value={shownTab}
            onChange={(value) => {
              if (isManagePositionTab(value)) onTabChange(value);
            }}
          />
          {/* the key gives every tab its own form state */}
          <div role="tabpanel" aria-label={TAB_LABELS[shownTab]}>
            {shownTab === 'withdraw' ? (
              <LendWithdrawForm
                key="withdraw"
                marketId={marketId}
                onSubmittingChange={setIsSubmitting}
              />
            ) : (
              <LendDepositForm
                key="lend"
                marketId={marketId}
                isAvailable={isLendAvailable}
                onSubmittingChange={setIsSubmitting}
              />
            )}
          </div>
        </Stack>
      </TransactionStageModalProvider>
    </Modal>
  );
};
