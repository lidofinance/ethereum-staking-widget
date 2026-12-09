import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatIsStrethToken: FC = () => {
  return (
    <FaqItem id="what-is-streth-token" title="What is strETH token?">
      <Body>
        The strETH token represents your share of the stRATEGY vault. Its value
        reflects the amount you deposited and the vault’s performance.
      </Body>
    </FaqItem>
  );
};
