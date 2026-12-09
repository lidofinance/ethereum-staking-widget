import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhoIsCurator: FC = () => {
  return (
    <FaqItem
      title="Who is the curator for EarnETH, and what's their role?"
      id={FAQ_IDS.curator}
    >
      <Body>
        One subVault, stRATEGY is curated by Mellow. The second one, GGV, is
        curated by Mellow as well. Their role includes overseeing strategy
        execution, risk management, and overall vault performance.
      </Body>
    </FaqItem>
  );
};
