import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const IsThereAFee: FC = () => {
  return (
    <FaqItem
      title="Is there a fee on deposits or withdrawals?"
      id={FAQ_IDS.fee}
    >
      <Body>
        There are no additional fees. However, as with any Ethereum transaction,
        you&apos;ll need to pay a network gas fee.
      </Body>
    </FaqItem>
  );
};
