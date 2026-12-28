import type { LendLoanToken } from '../manage-position/loan-tokens';
import type { BorrowLimit } from './borrow-rules';

export type LendBorrowFormValues = {
  amount: bigint | null;
  /** the token the loan is given in */
  token: LendLoanToken;
};

export type LendBorrowFormValidatedValues = LendBorrowFormValues & {
  amount: bigint;
};

/** what the checks of the form read */
export type LendBorrowFormData = {
  tokens: LendLoanToken[];
  /** undefined when the position or the market gives no limit */
  limit: BorrowLimit | undefined;
  /** undefined when it is not read: the gas is then not checked */
  etherBalance: bigint | undefined;
  /** the cost of the transaction; undefined until it is priced */
  getGasCost: (token: LendLoanToken) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendBorrowValidationContext = {
  readData: (() => Promise<LendBorrowFormData>) | null;
};
