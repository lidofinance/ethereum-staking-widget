import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatIsStrethToken: FC = () => {
  return (
    <FaqItem summary="What is strETH token?">
      <p>
        The strETH token represents your share of the stRATEGY vault. Its value
        reflects the amount you deposited and the vault’s performance.
      </p>
    </FaqItem>
  );
};
