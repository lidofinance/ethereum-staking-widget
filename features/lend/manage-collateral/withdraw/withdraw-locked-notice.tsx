import { MessageBox } from '@lidofinance/lido-app-ui';

import type { WithdrawLockReason } from './withdraw-rules';

const NOTICES: Record<WithdrawLockReason, { title?: string; text: string }> = {
  debt: {
    title: 'Your LTV exceeds Max LTV',
    text: 'All your active collateral secures your debt and can’t be withdrawn. Repay debt to unlock some or all of it.',
  },
  minimum: {
    text: 'Your active collateral is at or below the activation minimum and can’t back a loan. Repay your debt in full to withdraw your collateral, or supply more to bring it back above the minimum.',
  },
  maturing: {
    text: 'Your collateral is still maturing and can’t be withdrawn yet.',
  },
};

type WithdrawLockedNoticeProps = { reason: WithdrawLockReason };

/** why nothing can be withdrawn now */
export const WithdrawLockedNotice = ({ reason }: WithdrawLockedNoticeProps) => (
  <MessageBox
    variant={reason === 'maturing' ? 'warning' : 'error'}
    headline={NOTICES[reason].title}
    data-testid="lend-withdraw-locked-notice"
    data-reason={reason}
  >
    {NOTICES[reason].text}
  </MessageBox>
);
