import type { LendLoanToken } from '../loan-tokens';
import type { WithdrawLimitArgs } from './withdraw-limit';

export type LendWithdrawFormValues = {
  amount: bigint | null;
  /** the token the lender is paid in */
  token: LendLoanToken;
};

export type LendWithdrawFormValidatedValues = LendWithdrawFormValues & {
  amount: bigint;
};

/** what the checks of the form read */
export type LendWithdrawFormData = WithdrawLimitArgs & {
  /** undefined when it is not read: the gas is then not checked */
  etherBalance: bigint | undefined;
  /** the cost of the withdrawal transaction; undefined until it is priced */
  getGasCost: (token: LendLoanToken) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendWithdrawValidationContext = {
  readData: (() => Promise<LendWithdrawFormData>) | null;
};
