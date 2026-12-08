import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const CanICancelMyDeposit: FC = () => {
  return (
    <FaqItem summary="Can I cancel my deposit request?">
      <p>
        Yes. If your deposit request has not yet been fulfilled, you can cancel
        it in the Lido UI.
      </p>
    </FaqItem>
  );
};
