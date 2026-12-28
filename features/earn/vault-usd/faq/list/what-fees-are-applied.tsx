import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhatFeesAreApplied: FC = () => {
  return (
    <FaqItem
      title="What fees are applied when I deposit into EarnUSD?"
      id={FAQ_IDS.fees}
    >
      <Body>
        When you deposit, you receive earnUSD tokens that represent your share
        of the vault. Your earnUSD token balance does not decrease to pay fees.
        Instead, fees are reflected in the value of each earnUSD token:
      </Body>
      <FaqAnswerList>
        <Body as="li">
          <strong>Platform fee (AUM fee):</strong> flexible and capped at 0.5%
          of total holdings, pro-rated for the time your deposited tokens remain
          in the vault, and built into the earnUSD token price.
        </Body>
        <Body as="li">
          <strong>Performance fee:</strong> flexible and capped at 20% of
          accrued rewards, deducted from gains before those gains are reflected
          in the earnUSD token price.
        </Body>
      </FaqAnswerList>
      <Body>
        Fees may change to reflect market conditions, but they can never exceed
        these caps. You can always see the vault&apos;s current fees on the
        vault page.
      </Body>
      <Body>
        As a result, your earnUSD token balance stays the same, while the value
        per token adjusts over time to account for fees and performance.
      </Body>
    </FaqItem>
  );
};
