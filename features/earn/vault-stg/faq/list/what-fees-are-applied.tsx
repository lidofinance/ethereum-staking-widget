import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

export const WhatFeesAreApplied: FC = () => {
  return (
    <FaqItem
      title="What fees are applied when I deposit into stRATEGY?"
      id="deposit-fee"
    >
      <Body>
        When you deposit your tokens, you receive strETH tokens that represent
        your portion of the vault. Your strETH token balance never decreases to
        cover fees, instead, fees are reflected in the value of each strETH
        token:
      </Body>
      <FaqAnswerList>
        <Body as="li">
          Platform fee (AUM fee): 1% annually, pro-rated for the time your
          deposited tokens stay in the vault, is built into the strETH token’s
          price.
        </Body>
        <Body as="li">
          Performance fee (allocated to Mellow): 10% of the rewards accrued is
          deducted from gains before it’s reflected in the strETH token’s price.
        </Body>
      </FaqAnswerList>
      <Body>
        So, while your strETH token balance stays the same, the value per token
        adjusts to account for fees and performance.
      </Body>
    </FaqItem>
  );
};
