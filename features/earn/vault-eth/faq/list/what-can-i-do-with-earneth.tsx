import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhatCanIDoWithEarnEth: FC = () => {
  return (
    <FaqItem title="What can I do with earnETH token?" id={FAQ_IDS.tokenUse}>
      <Body>
        You can transfer it between wallets. Over time, it may also become
        usable across DeFi.
      </Body>
    </FaqItem>
  );
};
