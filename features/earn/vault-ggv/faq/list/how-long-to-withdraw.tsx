import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const HowLongToWithdraw: FC = () => {
  return (
    <FaqItem
      id="how-long-to-withdraw"
      title="How long does it take to withdraw?"
    >
      <Body>
        Withdrawals are instant. You receive WETH in the same transaction.
      </Body>
    </FaqItem>
  );
};
