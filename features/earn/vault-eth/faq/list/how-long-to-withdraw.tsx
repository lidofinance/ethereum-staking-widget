import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const HowLongToWithdraw: FC = () => {
  return (
    <FaqItem
      title="How long does it take to withdraw?"
      id={FAQ_IDS.withdrawTime}
    >
      <Body>
        Withdrawal speed depends on the withdrawal amount and the liquidity
        available in the buffer. Withdrawals are instant when the buffer can
        cover your request; larger requests go to the withdrawal queue and are
        usually settled within 72 hours, though bigger sizes may take longer.
        You can check progress in the Withdrawal section of the EarnETH UI.
      </Body>
    </FaqItem>
  );
};
