import type { LendLoanToken } from '../loan-tokens';

export type LendWithdrawFormValues = {
  amount: bigint | null;
  /** the token the lender is paid in */
  token: LendLoanToken;
};

export type LendWithdrawFormValidatedValues = LendWithdrawFormValues & {
  amount: bigint;
};

/** what the checks of the form read */
export type LendWithdrawFormData = {
  supplyAssets: bigint | undefined;
  supplyShares: bigint;
  maxWithdraw: bigint | undefined;
  maxRedeem: bigint | undefined;
  etherBalance: bigint;
  /** the cost of the withdrawal transaction; undefined until it is priced */
  getGasCost: (token: LendLoanToken) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendWithdrawValidationContext = {
  readData: (() => Promise<LendWithdrawFormData>) | null;
};
