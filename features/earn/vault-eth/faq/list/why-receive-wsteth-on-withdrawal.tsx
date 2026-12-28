import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhyReceiveWstethOnWithdrawal: FC = () => {
  return (
    <FaqItem
      title="Why, even though deposits are made in ETH, do I only receive wstETH on withdrawal?"
      id={FAQ_IDS.wstethWithdrawal}
    >
      <Body>
        Withdrawals are processed in wstETH because this format allows the vault
        to reduce the time to claim and complete a withdrawal.
      </Body>
    </FaqItem>
  );
};
