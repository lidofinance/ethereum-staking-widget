import { FC } from 'react';
import { Link } from '@lidofinance/lido-ui';
import { FaqItem } from 'features/earn/shared/faq';

export const WhatAreMellowPoints: FC = () => {
  const MELLOW_POINTS_DOCS_PATH =
    'https://docs.mellow.finance/strategy-vault/rewards#points';
  return (
    <FaqItem summary="What are Mellow points, and how are they calculated?">
      <p>
        You can find full details about loyalty points{' '}
        <Link href={MELLOW_POINTS_DOCS_PATH}>here</Link>.
      </p>
    </FaqItem>
  );
};
