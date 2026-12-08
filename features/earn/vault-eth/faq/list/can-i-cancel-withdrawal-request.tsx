import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const CanICancelMyWithdrawalRequest: FC = () => {
  return (
    <FaqItem
      title="Can I cancel my withdrawal request?"
      id={FAQ_IDS.cancelWithdrawal}
    >
      <Body>
        No, once the withdrawal request was created, it can&apos;t be cancelled.
      </Body>
    </FaqItem>
  );
};
