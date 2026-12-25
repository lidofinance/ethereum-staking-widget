import type { LendLoanToken } from '../manage-position/loan-tokens';

export type LendRepayFormValues = {
  amount: bigint | null;
  /** the token the repay is funded with */
  token: LendLoanToken;
  /**
   * The debt the user chose to repay whole, as the form showed it when the
   * amount was set; null for a part of the debt. Set by the form, not typed.
   */
  chosenWholeDebt: bigint | null;
};

export type LendRepayFormValidatedValues = LendRepayFormValues & {
  amount: bigint;
};

/** what the checks of the form read */
export type LendRepayFormData = {
  tokens: LendLoanToken[];
  /** undefined when the position is not read: nothing can be checked */
  debt: bigint | undefined;
  /** undefined when a balance is not read */
  loanTokenBalance: bigint | undefined;
  etherBalance: bigint | undefined;
  /** the cost of the transaction; undefined until it is priced */
  getGasCost: (token: LendLoanToken) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendRepayValidationContext = {
  readData: (() => Promise<LendRepayFormData>) | null;
};
