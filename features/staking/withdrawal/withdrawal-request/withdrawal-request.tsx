import { TabContent } from '../../utils';

import { WithdrawFaq } from '../faq';

import { WithdrawalForm } from './withdrawal-form';
import { WithdrawalNote } from './withdrawal-note';

/** the withdraw tab: the request form, with the queue note under it, and its FAQ */
export const WithdrawalRequest = () => (
  <TabContent>
    <WithdrawalForm />
    <WithdrawalNote />
    <WithdrawFaq />
  </TabContent>
);
