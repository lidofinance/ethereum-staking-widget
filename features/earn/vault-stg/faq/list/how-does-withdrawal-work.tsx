import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

export const HowDoesWithdrawalWork: FC = () => {
  return (
    <FaqItem
      id="how-does-withdrawal-work"
      title="How does the withdrawal work?"
    >
      <Body>The withdrawal process has two steps:</Body>
      <FaqAnswerList>
        <Body as="li">
          Request withdrawal by issuing a withdrawal request from strETH to
          wstETH tokens. Withdrawals are typically fulfilled within ~72 hours
          under normal conditions.
        </Body>
        <Body as="li">
          Claim: Claim your wstETH after the withdrawal request has been
          processed.
        </Body>
      </FaqAnswerList>
    </FaqItem>
  );
};
