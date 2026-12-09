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
        Typically, it takes up to 3 days, though it may be faster. You can check
        progress in the Withdrawal section of the Lido stRATEGY UI.
      </Body>
    </FaqItem>
  );
};
