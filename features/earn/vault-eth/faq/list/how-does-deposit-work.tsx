import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const HowDoesDepositWork: FC = () => {
  return (
    <FaqItem title="How does the deposit work?" id={FAQ_IDS.depositWork}>
      <>
        <Body>
          You can deposit ETH, WETH, stETH, or wstETH and, through the upgrade
          flow, also migrate strETH or DVstETH to receive earnETH share tokens
          from the EarnETH vault. Once you deposit, earnETH is issued directly
          to your wallet, with no pending state or separate claim step required.
        </Body>
        <Body>Note, that as part of the upgrade:</Body>
        <FaqAnswerList>
          <Body as="li">
            strETH will be integrated into the EarnETH vault as the stRATEGY
            subvault
          </Body>
          <Body as="li">
            DVstETH will be directly upgraded, with holders receiving an
            equivalent amount in earnETH share tokens
          </Body>
        </FaqAnswerList>
      </>
    </FaqItem>
  );
};
