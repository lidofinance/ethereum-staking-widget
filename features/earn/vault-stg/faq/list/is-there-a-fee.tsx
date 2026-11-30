import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const IsThereAFee: FC = () => {
  return (
    <FaqItem summary="Is there a fee on deposits or withdrawals?">
      <p>
        There are no additional fees. However, as with any Ethereum transaction,
        you’ll need to pay a network gas fee.
      </p>
    </FaqItem>
  );
};
