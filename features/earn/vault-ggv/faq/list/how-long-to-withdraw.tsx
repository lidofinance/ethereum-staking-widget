import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const HowLongToWithdraw: FC = () => {
  return (
    <FaqItem summary="How long does it take to withdraw?">
      <p>Withdrawals are instant. You receive WETH in the same transaction.</p>
    </FaqItem>
  );
};
