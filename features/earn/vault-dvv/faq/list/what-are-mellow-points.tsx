import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatAreMellowPoints: FC = () => {
  const MELLOW_POINTS_DOCS_PATH = 'https://docs.mellow.finance/points/overview';
  const TWITTER_POST_PATH =
    'https://x.com/LidoFinance/status/2044837898235646021';

  return (
    <FaqItem
      id="what-are-mellow-points"
      title="What are Mellow points, and how are they calculated?"
    >
      <Body>
        <TextLink size="inherit" href={TWITTER_POST_PATH}>
          Due to DVV migration
        </TextLink>
        , the points are applicable only till the end of April.{' '}
        <TextLink size="inherit" href={MELLOW_POINTS_DOCS_PATH}>
          Here
        </TextLink>{' '}
        you can find the breakdown of what these points consist of.
      </Body>
    </FaqItem>
  );
};
