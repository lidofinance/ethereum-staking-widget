import type { LendDepositToken } from './deposit-tokens';

export type LendDepositFormValues = {
  amount: bigint | null;
  token: LendDepositToken;
  /** the lender saw the bad debt warning and still wants to lend */
  isBadDebtAccepted: boolean;
};

export type LendDepositFormValidatedValues = LendDepositFormValues & {
  amount: bigint;
};

/** what the checks of the form read */
export type LendDepositFormData = {
  chainId: number;
  etherBalance: bigint;
  loanTokenBalance: bigint;
  /** the most the vault accepts now; undefined when it is not read */
  maxDeposit: bigint | undefined;
  hasBadDebt: boolean | undefined;
  /** the cost of the deposit transaction; undefined until it is priced */
  getGasCost: (token: LendDepositToken) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendDepositValidationContext = {
  readData: (() => Promise<LendDepositFormData>) | null;
};
