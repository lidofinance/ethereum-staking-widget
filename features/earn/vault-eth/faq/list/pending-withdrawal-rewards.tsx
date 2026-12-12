import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const PendingWithdrawalRewards: FC = () => {
  return (
    <FaqItem
      title="When I request the withdrawal and it's pending, do I still get the rewards?"
      id={FAQ_IDS.pendingWithdrawal}
    >
      <Body>
        Yes. Once you create a withdrawal request, and before your payout is
        allocated, your funds continue earning in the vault. As a result, the
        final claimable amount of wstETH may differ slightly from the initially
        requested seeing amount and it could be higher or lower.
      </Body>
    </FaqItem>
  );
};
