import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhatIsEarnEthToken: FC = () => {
  return (
    <FaqItem title="What is earnETH token?" id={FAQ_IDS.token}>
      <Body>
        The earnETH token represents your share of the EarnETH vault. Its value
        reflects the amount you deposited and the vault&apos;s performance.
      </Body>
    </FaqItem>
  );
};
