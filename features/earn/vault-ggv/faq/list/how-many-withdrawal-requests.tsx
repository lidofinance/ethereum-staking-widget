import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const HowManyWithdrawalRequests: FC = () => {
  return (
    <FaqItem summary="How many withdrawal requests can I have?">
      <p>
        You can have only one active request. To start another, cancel the
        existing one first.
      </p>
    </FaqItem>
  );
};
