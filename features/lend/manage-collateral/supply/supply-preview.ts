import {
  collateralValueInLoan,
  getHealthLevel,
  healthFactorHundredths,
  ltvWad,
  type HealthLevel,
  type StEthRate,
} from 'modules/lend';

import {
  NO_COLLATERAL,
  getMaturationProgress,
  getSuppliedCollateral,
  getSupplyDepositBlock,
  type MaturationProgress,
  type SupplyBuckets,
} from './supply-amounts';

type SupplyPreviewArgs = {
  amount: bigint | null;
  isStEth: boolean;
  /** the wallet balance of the form token; undefined when it is not read */
  balance: bigint | undefined;
  stEthRate: StEthRate | undefined;
  /** the position; undefined values are not read yet */
  collateral: bigint | undefined;
  debt: bigint | undefined;
  buckets: SupplyBuckets | undefined;
  /** the market; undefined values are not read yet */
  price: bigint | undefined;
  lltv: bigint;
  minDeposit: bigint;
  minActivation: bigint;
  hasInstantActivation: boolean;
};

export type SupplyPreview = {
  /** the collateral the typed amount is, whatever the balance: for its value */
  typedCollateral: bigint | undefined;
  collateralAfter: bigint | undefined;
  maturation: MaturationProgress;
  /** of the position after the supply, by the whole collateral */
  healthLevel: HealthLevel | undefined;
  healthFactorHundredths: bigint | undefined;
  ltv: bigint | undefined;
};

/**
 * What the form shows for its amount: the collateral after the supply, the
 * progress to the maturation threshold and the health of the position. An
 * amount over the balance is not a supply, so it changes none of them.
 */
export const getSupplyPreview = ({
  amount,
  isStEth,
  balance,
  stEthRate,
  collateral,
  debt,
  buckets,
  price,
  lltv,
  minDeposit,
  minActivation,
  hasInstantActivation,
}: SupplyPreviewArgs): SupplyPreview => {
  const typedCollateral = amount
    ? getSuppliedCollateral({ isStEth, amount, stEthRate })
    : undefined;
  const isSuppliable = !!amount && (balance === undefined || amount <= balance);
  const suppliedCollateral = isSuppliable ? typedCollateral : undefined;

  // without the buckets the first-deposit rules apply: the strictest ones
  const rulesBuckets = buckets ?? NO_COLLATERAL;
  const depositBlock =
    suppliedCollateral === undefined
      ? undefined
      : getSupplyDepositBlock({
          suppliedCollateral,
          isStEth,
          buckets: rulesBuckets,
          minDeposit,
          minActivation,
          hasInstantActivation,
        });

  const collateralAfter =
    suppliedCollateral && collateral !== undefined
      ? collateral + suppliedCollateral
      : undefined;
  // the whole collateral counts for health, as in a liquidation
  const shownCollateral = collateralAfter ?? collateral;
  const collateralValue =
    price && shownCollateral !== undefined
      ? collateralValueInLoan(shownCollateral, price)
      : undefined;

  return {
    typedCollateral,
    collateralAfter,
    maturation: getMaturationProgress({
      isStEth,
      amount: suppliedCollateral === undefined ? null : amount,
      dust: rulesBuckets.dust,
      minActivation,
      depositBlock,
      stEthRate,
    }),
    healthLevel: getHealthLevel(debt, collateralValue, lltv),
    healthFactorHundredths:
      collateralValue !== undefined && debt !== undefined
        ? healthFactorHundredths(collateralValue, lltv, debt)
        : undefined,
    ltv: ltvWad(debt, collateralValue),
  };
};
