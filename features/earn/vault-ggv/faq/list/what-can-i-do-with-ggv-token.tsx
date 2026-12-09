import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatCanIDoWithGGToken: FC = () => {
  return (
    <FaqItem
      id="what-can-i-do-with-ggv-token"
      title="What can I do with GG token?"
    >
      <Body>
        You can transfer it between wallets and also use them for deposits in
        the future. The GG token may have future DeFi utility. Keep an eye out
        for future announcements on Lido’s official channels.
      </Body>
    </FaqItem>
  );
};
