import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const HowDoesWithdrawalWork: FC = () => {
  return (
    <FaqItem
      id="how-does-withdrawal-work"
      title="How does the withdrawal work?"
    >
      <Body>
        You can withdraw your deposited position in DVstETH to wstETH with one
        request, which includes withdrawal and claim operation in one
        transaction. Once you create the withdrawal transaction, the
        withdrawable amount of wstETH will be in your wallet immediately, no
        waiting time needed for that operation.
      </Body>
    </FaqItem>
  );
};
