import type { LendLoanToken } from '../loan-tokens';

export type LendDepositFormValues = {
  amount: bigint | null;
  token: LendLoanToken;
  /** the lender saw the bad debt warning and still wants to lend */
  isBadDebtAccepted: boolean;
};

export type LendDepositFormValidatedValues = LendDepositFormValues & {
  amount: bigint;
};

/** what the checks of the form read */
export type LendDepositFormData = {
  chainId: number;
  /** undefined when the balance is not read */
  etherBalance: bigint | undefined;
  loanTokenBalance: bigint | undefined;
  /** the most the vault accepts now; undefined when it is not read */
  maxDeposit: bigint | undefined;
  hasBadDebt: boolean | undefined;
  /** the cost of the deposit transaction; undefined until it is priced */
  getGasCost: (token: LendLoanToken) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendDepositValidationContext = {
  readData: (() => Promise<LendDepositFormData>) | null;
};
