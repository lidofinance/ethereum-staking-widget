import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatIsLidoGGV: FC = () => {
  return (
    <FaqItem defaultExpanded summary="What is Lido GGV, and how does it work?">
      <p>
        The Golden Goose Vault (GGV) is designed to maximize rewards on ETH and
        (w)stETH deposits while continuously optimizing for the best
        opportunities across chains.
      </p>
    </FaqItem>
  );
};
