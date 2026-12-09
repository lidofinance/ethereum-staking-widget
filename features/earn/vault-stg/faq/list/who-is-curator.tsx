import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhoIsCurator: FC = () => {
  return (
    <FaqItem
      id="who-is-curator"
      title="Who is the curator for stRATEGY, and what’s their role?"
    >
      <Body>
        The curator for stRATEGY is Mellow, their role is overseeing strategy
        execution, risk management, and the overall performance of the vault.
      </Body>
    </FaqItem>
  );
};
