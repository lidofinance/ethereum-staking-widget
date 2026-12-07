import { Card, SectionTitle } from '@lidofinance/lido-app-ui';

import { STAKE_PATH } from '../routing';
import { BackLink } from '../utils';

import { WrapFaq } from './faq';
import { WrapForm } from './wrap-form';

export const Wrap = () => (
  <>
    <BackLink href={STAKE_PATH.stake}>Back to stake</BackLink>
    <Card align="stretch">
      <SectionTitle size="large" titleAs="h1" title="Wrap & Unwrap" />
      <WrapForm />
    </Card>
    <WrapFaq />
  </>
);
