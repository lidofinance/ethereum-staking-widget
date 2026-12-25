import type { CollateralWithdrawLimit, StEthRate } from 'modules/lend';
import type { LendCollateralTokens } from '../manage-collateral/collateral-tokens';
import type { LendLoanToken } from '../manage-position/loan-tokens';

export type LendRepayFormValues = {
  /** the repay; null when only collateral is withdrawn */
  amount: bigint | null;
  /** the token the repay is funded with */
  token: LendLoanToken;
  /**
   * The debt the user chose to repay whole, as the form showed it when the
   * amount was set; null for a part of the debt. Set by the form, not typed.
   */
  chosenWholeDebt: bigint | null;
  /** the collateral to withdraw after the repay; null for a repay alone */
  collateralAmount: bigint | null;
  /** the token the collateral is received in */
  collateralToken: string;
};

/** valid values have a repay, a collateral withdrawal, or both */
export type LendRepayFormValidatedValues = LendRepayFormValues;

/** what the checks of the collateral withdrawal read */
export type LendRepayCollateralData = {
  tokens: LendCollateralTokens;
  /** what the position lets out with a debt; undefined when it is not known */
  getWithdrawLimit: (debt: bigint) => CollateralWithdrawLimit | undefined;
  /** needed for stETH only; undefined when it is not read */
  stEthRate: StEthRate | undefined;
  isFrozen: boolean;
};

/** what the checks of the form read */
export type LendRepayFormData = {
  tokens: LendLoanToken[];
  /** undefined when the position is not read: nothing can be checked */
  debt: bigint | undefined;
  /** undefined when a balance is not read */
  loanTokenBalance: bigint | undefined;
  etherBalance: bigint | undefined;
  /** the cost of a repay, with or without collateral; undefined until priced */
  getGasCost: (
    token: LendLoanToken,
    hasCollateral: boolean,
  ) => bigint | undefined;
  /** the cost of a collateral withdrawal alone */
  getWithdrawGasCost: (isStEth: boolean) => bigint | undefined;
  isSmartAccount: boolean;
  /**
   * Reads what the collateral withdrawal is checked with. Undefined where
   * the market has no collateral withdrawal in this form.
   */
  readCollateral: (() => Promise<LendRepayCollateralData>) | undefined;
};

export type LendRepayValidationContext = {
  readData: (() => Promise<LendRepayFormData>) | null;
};
