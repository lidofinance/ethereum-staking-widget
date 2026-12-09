import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatCanIDoWithDVstETH: FC = () => {
  return (
    <FaqItem
      id="what-can-i-do-with-dvsteth"
      title="What can I do with DVstETH token?"
    >
      <Body>
        You can transfer it between wallets and also use it in DeFi, e.g.
        Gearbox and Balancer LP positions.
      </Body>
    </FaqItem>
  );
};
