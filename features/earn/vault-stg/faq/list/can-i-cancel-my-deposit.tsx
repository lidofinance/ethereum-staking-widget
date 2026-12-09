import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const CanICancelMyDeposit: FC = () => {
  return (
    <FaqItem
      id="can-i-cancel-my-deposit"
      title="Can I cancel my deposit request?"
    >
      <Body>
        Yes. If your deposit request has not yet been fulfilled, you can cancel
        it in the Lido UI.
      </Body>
    </FaqItem>
  );
};
