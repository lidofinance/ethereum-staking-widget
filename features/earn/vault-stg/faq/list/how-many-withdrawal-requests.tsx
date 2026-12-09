import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const HowManyWithdrawalRequests: FC = () => {
  return (
    <FaqItem
      id="how-many-withdrawal-requests"
      title="How many withdrawal requests can I have?"
    >
      <Body>You can have multiple withdrawal requests.</Body>
    </FaqItem>
  );
};
