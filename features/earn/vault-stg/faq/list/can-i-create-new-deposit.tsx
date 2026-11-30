import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const CanICreateANewDepositRequest: FC = () => {
  return (
    <FaqItem summary="If I don’t claim my deposited amount, can I create a new deposit request?">
      <p>
        Yes. Once your strETH is available for claiming, you can submit another
        deposit request. However, please note that when you create a new
        request, the claimable amount will be automatically transferred to your
        wallet as part of the new deposit transaction.
      </p>
    </FaqItem>
  );
};
