import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

// shared with the FAQ drawer on the vault list
export const WhatIsEarnEthAnswer = () => (
  <>
    <Body>
      EarnETH provides on-chain access to strategies involving ETH-denominated
      digital assets. It uses defined asset selection and risk controls,
      supported by transparent reporting.
    </Body>
    <Body>
      EarnETH consists of two subVaults, each subVault specializes in its
      respective strategy, and combining their strengths aims to deliver
      sustainable, risk-adjusted rewards for EarnETH users&apos; assets. Mellow
      is appointed to provide curation services for subVaults — stRATEGY and
      GGV.
    </Body>
  </>
);

export const WhatIsEarnEth: FC = () => {
  return (
    <FaqItem id={FAQ_IDS.whatIs} title="What is EarnETH, and how does it work?">
      <WhatIsEarnEthAnswer />
    </FaqItem>
  );
};
