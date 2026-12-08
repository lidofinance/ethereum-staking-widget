import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatCanIDoWithGGToken: FC = () => {
  return (
    <FaqItem summary="What can I do with GG token?">
      <p>
        You can transfer it between wallets and also use them for deposits in
        the future. The GG token may have future DeFi utility. Keep an eye out
        for future announcements on Lido’s official channels.
      </p>
    </FaqItem>
  );
};
