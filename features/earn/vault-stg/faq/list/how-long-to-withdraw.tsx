import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const HowLongToWithdraw: FC = () => {
  return (
    <FaqItem summary="How long does it take to withdraw?">
      <p>
        Typically, it takes up to 3 days, though it may be faster. You can check
        progress in the Withdrawal section of the Lido stRATEGY UI.
      </p>
    </FaqItem>
  );
};
