import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatIsDVstETH: FC = () => {
  return (
    <FaqItem id="what-is-dvsteth" title="What is DVstETH token?">
      <Body>
        DVstETH is a wrapped Liquid Staking Token powered by the Lido protocol’s
        wstETH, allowing vault depositors to reuse their staking receipts across
        the DeFi ecosystem.
      </Body>
    </FaqItem>
  );
};
