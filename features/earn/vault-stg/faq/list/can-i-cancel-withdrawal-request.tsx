import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const CanICancelMyWithdrawalRequest: FC = () => {
  return (
    <FaqItem
      id="can-i-cancel-withdrawal-request"
      title="Can I cancel my withdrawal request?"
    >
      <Body>
        No, once the withdrawal request was created, it can’t be cancelled.
      </Body>
    </FaqItem>
  );
};
