import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatIsDVstETH: FC = () => {
  return (
    <FaqItem summary="What is DVstETH token?">
      <p>
        DVstETH is a wrapped Liquid Staking Token powered by the Lido protocol’s
        wstETH, allowing vault depositors to reuse their staking receipts across
        the DeFi ecosystem.
      </p>
    </FaqItem>
  );
};
