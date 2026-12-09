import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const HowDoesWithdrawalWork: FC = () => {
  return (
    <FaqItem
      id="how-does-withdrawal-work"
      title="How does the withdrawal work?"
    >
      <Body>
        You can withdraw your GG tokens into WETH instantly in a single
        transaction.
      </Body>
    </FaqItem>
  );
};
