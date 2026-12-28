import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const IsThereAFee: FC = () => {
  return (
    <FaqItem
      id="is-there-a-fee"
      title="Is there a fee on deposits or withdrawals?"
    >
      <Body>
        There are no additional fees. However, as with any Ethereum transaction,
        you’ll need to pay a network gas fee.
      </Body>
    </FaqItem>
  );
};
