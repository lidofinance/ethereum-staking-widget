import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatCanIDoWithDVstETH: FC = () => {
  return (
    <FaqItem summary="What can I do with DVstETH token?">
      <p>
        You can transfer it between wallets and also use it in DeFi, e.g.
        Gearbox and Balancer LP positions.
      </p>
    </FaqItem>
  );
};
