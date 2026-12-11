import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatIsLidoStrategy: FC = () => {
  return (
    <FaqItem
      id="what-is-lido-strategy"
      title="What is Lido stRATEGY, and how does it work?"
    >
      <Body>
        stRATEGY amplifies staking rewards by allocating deposited tokens across
        highly liquid and diverse DeFi opportunities, while strengthening the
        stETH ecosystem. All curator actions follow a pre-defined but
        continuously evolving set of controls, enabling flexible asset
        management with a high degree of transparency and integrity.
      </Body>
    </FaqItem>
  );
};
