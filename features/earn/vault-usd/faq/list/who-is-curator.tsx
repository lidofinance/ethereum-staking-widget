import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const WhoIsCurator: FC = () => {
  return (
    <FaqItem
      title="Who is the curator for EarnUSD, and what's their role?"
      id={FAQ_IDS.curator}
    >
      <Body>
        The two EarnUSD subVaults are curated by{' '}
        <TextLink size="inherit" href="https://mellow.finance/" target="_blank">
          Mellow
        </TextLink>
        . Their role includes overseeing strategy execution, risk management,
        and overall vault performance.
      </Body>
    </FaqItem>
  );
};
