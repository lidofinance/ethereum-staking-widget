import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatCanIDoWithStreth: FC = () => {
  return (
    <FaqItem summary="What can I do with strETH token?">
      <p>
        You can transfer it between wallets and also use it in DeFi, e.g. Pendle
        LP positions.
      </p>
    </FaqItem>
  );
};
