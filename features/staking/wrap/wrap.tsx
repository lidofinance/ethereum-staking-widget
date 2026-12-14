import { Card, SectionTitle } from '@lidofinance/lido-app-ui';

import { BackLink } from 'shared/components/back-link';

import { STAKE_PATH } from '../routing';
import { StakingPage } from '../staking-layout';
import { WrapFaq } from './faq';
import { WrapForm } from './wrap-form';

export const WrapPage = () => (
  <StakingPage title="Wrap">
    <BackLink href={STAKE_PATH.stake}>Back to stake</BackLink>
    <Card align="stretch">
      <SectionTitle size="large" titleAs="h1" title="Wrap & Unwrap" />
      <WrapForm />
    </Card>
    <WrapFaq />
  </StakingPage>
);
