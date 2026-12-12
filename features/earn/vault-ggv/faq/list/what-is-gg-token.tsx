import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatIsGGToken: FC = () => {
  return (
    <FaqItem id="what-is-gg-token" title="What is GG token?">
      <Body>
        The GG token represents your share of the GGV vault. Its value reflects
        the amount you deposited and the vault’s performance. Please note that
        for the first 24 hours after a deposit, the token cannot be transferred.
      </Body>
    </FaqItem>
  );
};
