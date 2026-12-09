import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatCanIDoWithStreth: FC = () => {
  return (
    <FaqItem
      id="what-can-i-do-with-streth"
      title="What can I do with strETH token?"
    >
      <Body>
        You can transfer it between wallets and also use it in DeFi, e.g. Pendle
        LP positions.
      </Body>
    </FaqItem>
  );
};
