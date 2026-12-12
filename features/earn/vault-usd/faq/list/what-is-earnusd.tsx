import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

// shared with the FAQ drawer on the vault list
export const WhatIsEarnUsdAnswer = () => (
  <>
    <Body>
      EarnUSD provides on-chain access to strategies involving USD-denominated
      digital assets. It uses defined asset selection and risk controls,
      supported by transparent reporting.
    </Body>
    <Body>
      EarnUSD consists of two subVaults, each subVault specializes in its
      respective strategy, and combining their strengths aims to deliver
      risk-adjusted rewards for EarnUSD users&apos; stable assets. Mellow is
      appointed to provide curation services for both subVaults.
    </Body>
  </>
);

export const WhatIsEarnUsd: FC = () => {
  return (
    <FaqItem id={FAQ_IDS.whatIs} title="What is EarnUSD, and how does it work?">
      <WhatIsEarnUsdAnswer />
    </FaqItem>
  );
};
