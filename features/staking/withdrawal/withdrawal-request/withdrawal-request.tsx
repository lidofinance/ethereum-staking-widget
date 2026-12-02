import { TabContent } from '../../utils';

import { WithdrawalForm } from './withdrawal-form';
import { WithdrawalNote } from './withdrawal-note';

/** the withdraw tab: the request form, with the queue note under it */
export const WithdrawalRequest = () => (
  <TabContent>
    <WithdrawalForm />
    <WithdrawalNote />
  </TabContent>
);
