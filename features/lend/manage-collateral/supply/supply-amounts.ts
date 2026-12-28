import {
  getCollateralDepositBlock,
  stEthDepositFor,
  stEthDepositInWstEth,
  wstEthToStEth,
  type CollateralDepositBlock,
  type LendCollateralBuckets,
  type StEthRate,
} from 'modules/lend';

/** the parts of the collateral the deposit rules read */
export type SupplyBuckets = Pick<
  LendCollateralBuckets,
  'active' | 'activating' | 'dust'
>;

/** the rules of a position with no collateral: the strictest ones */
export const NO_COLLATERAL: SupplyBuckets = {
  active: 0n,
  activating: 0n,
  dust: 0n,
};

type TokenAmountArgs = {
  /** the amount is in stETH, which is wrapped on the way */
  isStEth: boolean;
  /** undefined when it is not read: no stETH amount can be converted */
  stEthRate: StEthRate | undefined;
};

type SuppliedCollateralArgs = TokenAmountArgs & { amount: bigint };

/**
 * The collateral that reaches the position for an amount of the form, at
 * least: stETH is wrapped on the way and a little is left for its rounding.
 * Undefined for stETH without a rate.
 */
export const getSuppliedCollateral = ({
  isStEth,
  amount,
  stEthRate,
}: SuppliedCollateralArgs) => {
  if (!isStEth) return amount;
  return stEthRate ? stEthDepositInWstEth(amount, stEthRate) : undefined;
};

type CollateralInTokenArgs = TokenAmountArgs & { collateral: bigint };

/** the amount of the form token that puts `collateral` on the position */
export const getAmountForCollateral = ({
  isStEth,
  collateral,
  stEthRate,
}: CollateralInTokenArgs) => {
  if (!isStEth) return collateral;
  return stEthRate ? stEthDepositFor(collateral, stEthRate) : undefined;
};

type MaturationArgs = TokenAmountArgs & {
  /** the form amount; null for an empty or an invalid one */
  amount: bigint | null;
  /** collateral under the threshold that waits on the position */
  dust: bigint;
  minActivation: bigint;
  depositBlock: CollateralDepositBlock | undefined;
};

export type MaturationState = 'empty' | 'blocked' | 'reached' | 'allowed';

export type MaturationProgress = {
  /** what counts towards the threshold, and the threshold, in the form token */
  value: bigint | undefined;
  threshold: bigint | undefined;
  /** 0 to 1 */
  ratio: number;
  state: MaturationState;
};

const RATIO_SCALE = 10_000n;

// full without a threshold, empty without a value
const getRatio = (value: bigint | undefined, threshold: bigint) => {
  if (!threshold) return 1;
  if (value === undefined) return 0;
  const scaled = (value * RATIO_SCALE) / threshold;
  return (
    Number(scaled > RATIO_SCALE ? RATIO_SCALE : scaled) / Number(RATIO_SCALE)
  );
};

/**
 * The progress towards the amount from which collateral starts to mature.
 * The waiting collateral and the new deposit count; matured collateral does
 * not. The state is judged in collateral, the figures are shown in the form
 * token.
 */
export const getMaturationProgress = ({
  isStEth,
  amount,
  dust,
  minActivation,
  depositBlock,
  stEthRate,
}: MaturationArgs): MaturationProgress => {
  const deposit =
    amount === null
      ? 0n
      : getSuppliedCollateral({ isStEth, amount, stEthRate });
  const total = deposit === undefined ? undefined : dust + deposit;

  let state: MaturationState = 'allowed';
  if (!total) state = 'empty';
  else if (depositBlock) state = 'blocked';
  else if (total >= minActivation) state = 'reached';

  const ratio = getRatio(total, minActivation);

  if (!isStEth) return { value: total, threshold: minActivation, ratio, state };

  // In stETH the threshold is what must be typed on top of the waiting
  // collateral, so an amount of exactly the gap reaches it.
  if (!stEthRate)
    return { value: undefined, threshold: undefined, ratio, state };
  const dustInStEth = wstEthToStEth(dust, stEthRate);
  const gap = minActivation > dust ? minActivation - dust : 0n;
  return {
    value: dustInStEth + (amount ?? 0n),
    threshold: dustInStEth + (gap ? stEthDepositFor(gap, stEthRate) : 0n),
    ratio,
    state,
  };
};

type DepositBlockArgs = {
  /** the collateral that reaches the position */
  suppliedCollateral: bigint;
  isStEth: boolean;
  buckets: SupplyBuckets;
  minDeposit: bigint;
  minActivation: bigint;
  /** of the account; a stETH deposit is made by the adapter, not by it */
  hasInstantActivation: boolean;
};

/** why the market refuses the deposit; none when it takes it */
export const getSupplyDepositBlock = ({
  suppliedCollateral,
  isStEth,
  buckets,
  minDeposit,
  minActivation,
  hasInstantActivation,
}: DepositBlockArgs) =>
  getCollateralDepositBlock({
    assets: suppliedCollateral,
    dust: buckets.dust,
    activeAndActivating: buckets.active + buckets.activating,
    minDeposit,
    minActivation,
    hasInstantActivation: !isStEth && hasInstantActivation,
  });
