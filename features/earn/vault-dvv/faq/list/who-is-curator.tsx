import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhoIsCurator: FC = () => {
  const STEAKHOUSE_URL = 'https://www.steakhouse.financial/';
  return (
    <FaqItem
      id="who-is-curator"
      title="Who is the curator for DVV, and what’s their role?"
    >
      <Body>
        The curator for DVV is{' '}
        <TextLink size="inherit" href={STEAKHOUSE_URL}>
          {' '}
          Steakhouse Financial
        </TextLink>
        , their role is overseeing strategy execution and managing the
        vault&apos;s operational flow.
      </Body>
    </FaqItem>
  );
};
