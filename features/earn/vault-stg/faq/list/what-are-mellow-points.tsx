import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatAreMellowPoints: FC = () => {
  const MELLOW_POINTS_DOCS_PATH =
    'https://docs.mellow.finance/strategy-vault/rewards#points';
  return (
    <FaqItem
      id="what-are-mellow-points"
      title="What are Mellow points, and how are they calculated?"
    >
      <Body>
        You can find full details about loyalty points{' '}
        <TextLink size="inherit" href={MELLOW_POINTS_DOCS_PATH}>
          here
        </TextLink>
        .
      </Body>
    </FaqItem>
  );
};
