import { WithdrawalRequestsModal } from './withdrawal-requests-modal';
import { WithdrawalsSummary } from './withdrawals-summary';

/** the account's withdrawals: the summary row (in the position card) and
 * the requests modal; under the `ClaimProvider` */
export const WithdrawalClaim = () => (
  <>
    <WithdrawalsSummary />
    <WithdrawalRequestsModal />
  </>
);
