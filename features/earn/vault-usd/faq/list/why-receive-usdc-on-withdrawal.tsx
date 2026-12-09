import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhyReceiveUsdcOnWithdrawal: FC = () => {
  return (
    <FaqItem
      title="Why, even though deposits are made in USDC/USDT/USDe, do I only receive USDC or USDT on withdrawal?"
      id={FAQ_IDS.usdcWithdrawal}
    >
      <Body>
        Withdrawals are processed in USDC or USDT because this format allows the
        vault to reduce the time to claim and complete a withdrawal.
      </Body>
    </FaqItem>
  );
};
