import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhatIsEarnUsdToken: FC = () => {
  return (
    <FaqItem title="What is earnUSD token?" id={FAQ_IDS.token}>
      <Body>
        The earnUSD token represents your share of the EarnUSD vault. Its value
        reflects the amount you deposited and the vault&apos;s performance.
      </Body>
    </FaqItem>
  );
};
