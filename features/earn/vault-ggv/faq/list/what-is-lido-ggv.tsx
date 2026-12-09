import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatIsLidoGGV: FC = () => {
  return (
    <FaqItem
      id="what-is-lido-ggv"
      title="What is Lido GGV, and how does it work?"
    >
      <Body>
        The Golden Goose Vault (GGV) is designed to maximize rewards on ETH and
        (w)stETH deposits while continuously optimizing for the best
        opportunities across chains.
      </Body>
    </FaqItem>
  );
};
