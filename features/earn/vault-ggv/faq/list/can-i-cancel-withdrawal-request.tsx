import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const CanICancelWithdrawalRequest: FC = () => {
  return (
    <FaqItem summary="Can I cancel my withdrawal request?">
      <p>
        Yes. If your withdrawal request has not yet been fulfilled, you can
        cancel it in the Lido UI.
      </p>
    </FaqItem>
  );
};
