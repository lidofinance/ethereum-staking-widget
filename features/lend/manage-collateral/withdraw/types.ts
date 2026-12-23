import type { CollateralWithdrawLimit, StEthRate } from 'modules/lend';
import type { LendCollateralTokens } from '../collateral-tokens';

export type LendWithdrawCollateralFormValues = {
  amount: bigint | null;
  /** the token the account receives: the collateral token or stETH */
  token: string;
};

export type LendWithdrawCollateralFormValidatedValues =
  LendWithdrawCollateralFormValues & { amount: bigint };

/** what the checks of the form read */
export type LendWithdrawCollateralFormData = {
  tokens: LendCollateralTokens;
  /** undefined when the position gives no limit: nothing can be checked */
  limit: CollateralWithdrawLimit | undefined;
  /** needed for stETH only; undefined when it is not read */
  stEthRate: StEthRate | undefined;
  etherBalance: bigint | undefined;
  /** the cost of the transaction; undefined until it is priced */
  getGasCost: (isStEth: boolean) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendWithdrawCollateralValidationContext = {
  readData: (() => Promise<LendWithdrawCollateralFormData>) | null;
};
