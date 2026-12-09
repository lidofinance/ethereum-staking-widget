import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

// shared with the FAQ drawer on the vault list
export const HowDoesWithdrawalWorkAnswer = () => (
  <>
    <Body>You can withdraw from EarnUSD to USDC or USDT.</Body>
    <Body>The withdrawal process has two steps:</Body>
    <FaqAnswerList>
      <Body as="li">
        <strong>Request withdrawal</strong> by issuing a withdrawal request from
        earnUSD to USDC or USDT.
        <FaqAnswerList>
          <Body as="li">
            <strong>USDC — instant or queued.</strong> If the buffer has enough
            liquidity to cover your request, it&apos;s fulfilled instantly.
            Otherwise, your request enters the withdrawal queue, which is
            typically settled within ~72 hours.
          </Body>
          <Body as="li">
            <strong>USDT — queued only.</strong> USDT withdrawals are always
            processed asynchronously through the withdrawal queue, typically
            settled within ~72 hours. Instant fulfillment from the buffer is not
            available for USDT.
          </Body>
        </FaqAnswerList>
      </Body>
      <Body as="li">
        <strong>Claim</strong> your USDC or USDT once the withdrawal request has
        been processed.
      </Body>
    </FaqAnswerList>
  </>
);

export const HowDoesWithdrawalWork: FC = () => {
  return (
    <FaqItem title="How does the withdrawal work?" id={FAQ_IDS.withdrawalWork}>
      <HowDoesWithdrawalWorkAnswer />
    </FaqItem>
  );
};
