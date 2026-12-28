import { SecurityNote } from '@lidofinance/lido-app-ui';

import { TabContent } from '../utils';

import { StakeFaq } from './faq';
import { StakeForm } from './stake-form';

/** the stake tab: the form, with the security note under it, and its FAQ */
export const Stake = () => (
  <TabContent>
    <StakeForm />
    <SecurityNote>Non-custodial. Audited. Open-source.</SecurityNote>
    <StakeFaq />
  </TabContent>
);
