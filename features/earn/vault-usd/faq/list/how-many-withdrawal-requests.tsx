import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const HowManyWithdrawalRequests: FC = () => {
  return (
    <FaqItem
      title="How many withdrawal requests can I have?"
      id={FAQ_IDS.withdrawalRequests}
    >
      <Body>You can have multiple withdrawal requests.</Body>
    </FaqItem>
  );
};
