import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const HowDoesWithdrawalWork: FC = () => {
  return (
    <FaqItem summary="How does the withdrawal work?">
      <p>
        You can withdraw your GG tokens into WETH instantly in a single
        transaction.
      </p>
    </FaqItem>
  );
};
