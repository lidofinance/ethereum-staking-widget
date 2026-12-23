import type { StEthRate } from 'modules/lend';
import type { LendCollateralTokens } from '../collateral-tokens';
import type { SupplyBuckets } from './supply-amounts';

export type LendSupplyCollateralFormValues = {
  amount: bigint | null;
  /** the token of the amount: the collateral token or stETH */
  token: string;
};

export type LendSupplyCollateralFormValidatedValues =
  LendSupplyCollateralFormValues & { amount: bigint };

/** what the checks of the form read */
export type LendSupplyCollateralFormData = {
  tokens: LendCollateralTokens;
  /** undefined when the balance is not read */
  collateralBalance: bigint | undefined;
  /** the stETH of the wallet with its rate; undefined when it is not read */
  stEth: { balance: bigint; rate: StEthRate } | undefined;
  etherBalance: bigint | undefined;
  /** undefined when the position is not read: the rules cannot be checked */
  buckets: SupplyBuckets | undefined;
  minDeposit: bigint;
  minActivation: bigint;
  hasInstantActivation: boolean;
  collateralDecimals: number;
  /** the cost of the transaction; undefined until it is priced */
  getGasCost: (isStEth: boolean) => bigint | undefined;
  isSmartAccount: boolean;
};

export type LendSupplyCollateralValidationContext = {
  readData: (() => Promise<LendSupplyCollateralFormData>) | null;
};
