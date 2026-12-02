import { SecurityNote } from '@lidofinance/lido-app-ui';

import { TabContent } from '../utils';

import { StakeForm } from './stake-form';

/** the stake tab: the form, with the security note under it */
export const Stake = () => (
  <TabContent>
    <StakeForm />
    <SecurityNote />
  </TabContent>
);
