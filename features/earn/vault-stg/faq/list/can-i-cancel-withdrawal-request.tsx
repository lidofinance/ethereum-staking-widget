import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const CanICancelMyWithdrawalRequest: FC = () => {
  return (
    <FaqItem summary="Can I cancel my withdrawal request?">
      <p>No, once the withdrawal request was created, it can’t be cancelled.</p>
    </FaqItem>
  );
};
