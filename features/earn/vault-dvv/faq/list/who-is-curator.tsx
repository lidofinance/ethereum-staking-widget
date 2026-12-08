import { FC } from 'react';
import { Link } from '@lidofinance/lido-ui';
import { FaqItem } from 'features/earn/shared/faq';

export const WhoIsCurator: FC = () => {
  const STEAKHOUSE_URL = 'https://www.steakhouse.financial/';
  return (
    <FaqItem summary="Who is the curator for DVV, and what’s their role?">
      <p>
        The curator for DVV is{' '}
        <Link href={STEAKHOUSE_URL}> Steakhouse Financial</Link>, their role is
        overseeing strategy execution and managing the vault&apos;s operational
        flow.
      </p>
    </FaqItem>
  );
};
