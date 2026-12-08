import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const HowDoIClaimMyRewards: FC = () => {
  return (
    <FaqItem title="How do I claim my rewards?" id={FAQ_IDS.claimRewards}>
      <Body>
        Accrued rewards, as well as possible additional rewards, are
        automatically accounted for in the value of the earnUSD token. Rewards
        are automatically included in your earnUSD token balance and are
        realized upon withdrawal into the amount of USDC or USDT.
      </Body>
    </FaqItem>
  );
};
