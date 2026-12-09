import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const HowDoesWithdrawalWork: FC = () => {
  return (
    <FaqItem title="How does the withdrawal work?" id={FAQ_IDS.withdrawalWork}>
      <Body>The withdrawal process has two steps:</Body>
      <FaqAnswerList>
        <Body as="li">
          <strong>Request withdrawal</strong> by issuing a withdrawal request
          from earnETH to wstETH. If the buffer has enough liquidity to cover
          your request, it&apos;s fulfilled instantly. Otherwise, your request
          enters the withdrawal queue, which is typically settled within ~72
          hours.
        </Body>
        <Body as="li">
          <strong>Claim</strong> your wstETH once the withdrawal request has
          been processed.
        </Body>
      </FaqAnswerList>
    </FaqItem>
  );
};
