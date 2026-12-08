import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const WhoIsCurator: FC = () => {
  return (
    <FaqItem summary="Who is the curator for GGV and what’s their role?">
      <p>
        The curator for GGV is Veda, their role is overseeing strategy
        execution, risk management, and the overall performance of the vault.
      </p>
    </FaqItem>
  );
};
