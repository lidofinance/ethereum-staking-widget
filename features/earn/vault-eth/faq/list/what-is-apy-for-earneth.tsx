import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

// shared with the FAQ drawer on the vault list
export const WhatIsApyForEarnEthAnswer = () => (
  <>
    <Body>
      EarnETH APY comes from continuous reward generation across its underlying
      apps and protocols (e.g., lending, staking, liquidity provision) within
      the relevant subVaults. These rewards are automatically compounded into
      the vault, so your earnETH tokens increase in value over time without
      requiring manual action. Details can be found{' '}
      <TextLink
        size="inherit"
        target="_blank"
        href="https://metavaults.mellow.finance/apy"
      >
        here
      </TextLink>
      .
    </Body>
    <Body>
      <em>
        Please note that APY figures are estimates and may change at any time.
        Past performance is not a guarantee of future results. Rewards are
        influenced by factors outside the platform&apos;s control, including
        changes to blockchain protocols and validator performance.
      </em>
    </Body>
  </>
);

export const WhatIsApyForEarnEth: FC = () => {
  return (
    <FaqItem
      title="What is APY for EarnETH, and how is it calculated?"
      id={FAQ_IDS.apy}
    >
      <WhatIsApyForEarnEthAnswer />
    </FaqItem>
  );
};
