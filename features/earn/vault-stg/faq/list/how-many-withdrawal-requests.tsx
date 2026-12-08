import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const HowManyWithdrawalRequests: FC = () => {
  return (
    <FaqItem summary="How many withdrawal requests can I have?">
      <p>You can have multiple withdrawal requests.</p>
    </FaqItem>
  );
};
