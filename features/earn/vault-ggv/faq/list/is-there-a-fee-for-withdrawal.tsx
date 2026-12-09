import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const IsThereAFeeForWithdrawal: FC = () => {
  return (
    <FaqItem
      id="is-there-a-fee-for-withdrawal"
      title="Is there a fee for withdrawal?"
    >
      <Body>
        There’s no withdrawal fee. However, as with any Ethereum transaction,
        you’ll need to pay a network gas fee.
      </Body>
    </FaqItem>
  );
};
