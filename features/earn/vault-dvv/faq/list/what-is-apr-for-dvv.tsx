import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { FaqAnswerList, FaqItem } from 'shared/faq';

export const WhatIsAprForDVV: FC = () => {
  const LIDO_APR_PATH = `${config.docsOrigin}/integrations/api/#lido-apr`;
  const LIDO_APR_PATH_TEXT = 'Learn more';
  const SSV_OBOL_REWARDS_PATH =
    'https://docs.mellow.finance/dvsteth-vault/overview';

  return (
    <FaqItem
      title="What is APR for DVV, and how is it calculated?"
      id="what-is-apr-for-dvv"
    >
      <Body>
        APR is the annual percentage rate without compounding. DVV APR is net
        APR nominated in ETH and consists of stETH APR, SSV, and Obol rewards:
      </Body>
      <FaqAnswerList>
        <Body as="li">
          stETH APR based on Lido’s Ethereum staking rewards.{' '}
          <TextLink size="inherit" href={LIDO_APR_PATH}>
            {LIDO_APR_PATH_TEXT}
          </TextLink>
          .
        </Body>
        <Body as="li">
          SSV and Obol rewards calculated daily based on token-to-ETH prices,
          vault liquidity, and reward distributions. You can find the full
          formula in the{' '}
          <TextLink size="inherit" href={SSV_OBOL_REWARDS_PATH}>
            documentation.
          </TextLink>
        </Body>
      </FaqAnswerList>
      <Body>
        <i>
          Please note that APR figures are only estimates and subject to change
          at any time. Past performance is not a guarantee of future results.
          Rewards are influenced by factors outside the platform’s control,
          including changes to blockchain protocols and validator performance.
        </i>
      </Body>
    </FaqItem>
  );
};
