import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhatCanIDoWithEarnUsd: FC = () => {
  return (
    <FaqItem title="What can I do with earnUSD token?" id={FAQ_IDS.tokenUse}>
      <Body>You can transfer it between wallets and also use it in DeFi.</Body>
    </FaqItem>
  );
};
