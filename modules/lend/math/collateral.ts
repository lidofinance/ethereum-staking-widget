import { ceilDiv, ORACLE_PRICE_SCALE, positiveDifference, WAD } from './units';

// Value math mirrors LidoLend._isHealthy and the controller's _getMaxBorrow.
// It stays in bigint: a float rounding would offer amounts the chain reverts.

export type MarketLltv = { lltv: bigint; liquidationBuffer?: bigint };

// every limit the UI offers stops this far below the liquidation line
const DEFAULT_LIQUIDATION_BUFFER_WAD = WAD / 100n;

/** the LLTV the UI plans against; the raw `lltv` stays the liquidation LTV */
export const safeLltv = ({
  lltv,
  liquidationBuffer = DEFAULT_LIQUIDATION_BUFFER_WAD,
}: MarketLltv) => positiveDifference(lltv, liquidationBuffer);

/** collateral in loan token units: collateral x price / 1e36 */
export const collateralValueInLoan = (collateral: bigint, price: bigint) =>
  (collateral * price) / ORACLE_PRICE_SCALE;

/**
 * A loan token amount in collateral tokens at the oracle price. It rounds
 * down, as the core does when a settlement takes collateral.
 */
export const loanToCollateral = (loanAssets: bigint, price: bigint) =>
  price ? (loanAssets * ORACLE_PRICE_SCALE) / price : 0n;

export const maxBorrow = (collateralValue: bigint, lltv: bigint) =>
  (collateralValue * lltv) / WAD;

/** `_getMaxBorrow` answers 0 while the active collateral is under `minActivation` */
export const borrowCapacity = (
  active: bigint,
  collateralValue: bigint,
  minActivation: bigint,
) => (active < minActivation ? 0n : collateralValue);

export const remainingBorrow = (
  collateralValue: bigint,
  targetLtv: bigint,
  debt: bigint,
) => positiveDifference(maxBorrow(collateralValue, targetLtv), debt);

/** debt / collateral value in WAD, rounded up; undefined without a value */
export const ltvWad = (
  debt: bigint | undefined,
  collateralValue: bigint | undefined,
) =>
  debt === 0n
    ? 0n
    : debt === undefined || !collateralValue
      ? undefined
      : ceilDiv(debt * WAD, collateralValue);

/**
 * The LTV after a change of the position. The whole collateral counts, as in
 * the core's `_isHealthy`. Undefined with debt and no collateral value.
 */
export const projectedLtvWad = (
  debtAfter: bigint,
  collateralAfter: bigint,
  price: bigint,
) =>
  ltvWad(
    debtAfter,
    collateralAfter > 0n ? collateralValueInLoan(collateralAfter, price) : 0n,
  );

/**
 * The two parts of a vault exit larger than the liquidity, when it fills
 * whole: loan tokens up to the liquidity and collateral for the rest, at the
 * oracle price.
 */
export const splitExitOverLiquidity = (
  requestedAssets: bigint,
  liquidity: bigint,
  price: bigint,
) =>
  requestedAssets <= liquidity
    ? { loanAssets: requestedAssets, collateral: 0n }
    : {
        loanAssets: liquidity,
        collateral: loanToCollateral(requestedAssets - liquidity, price),
      };

/** floored, so a position just under 1.00 never reads as 1.00; none without debt */
export const healthFactorHundredths = (
  collateralValue: bigint,
  lltv: bigint,
  debt: bigint,
) => (debt === 0n ? undefined : (collateralValue * lltv * 100n) / (debt * WAD));

export type HealthLevel = 'safe' | 'moderate' | 'risky';

/** safe under half of the liquidation LTV, risky from four fifths of it */
export const getHealthLevel = (
  debt: bigint | undefined,
  collateralValue: bigint | undefined,
  lltv: bigint,
): HealthLevel | undefined => {
  if (debt === 0n) return 'safe';
  if (debt === undefined || collateralValue === undefined) return undefined;
  const liquidationDebt = collateralValue * lltv;
  if (debt * WAD * 2n < liquidationDebt) return 'safe';
  if (debt * WAD * 5n < liquidationDebt * 4n) return 'moderate';
  return 'risky';
};

/** the factor of LidoLend.liquidate, with the constants of its ConstantsLib */
export const liquidationIncentiveFactor = (lltv: bigint) => {
  const cursor = (3n * WAD) / 10n;
  const cap = (115n * WAD) / 100n;
  const factor = (WAD * WAD) / (WAD - (cursor * (WAD - lltv)) / WAD);
  return factor < cap ? factor : cap;
};

// Invert both floors of the core's _isHealthy, in reverse order.
// `undefined` means no answer exists: all of the collateral is locked.
export const minCollateralForDebt = (
  debt: bigint,
  lltv: bigint,
  price: bigint | undefined,
) => {
  if (debt === 0n) return 0n;
  if (!lltv || !price) return undefined;
  return ceilDiv(ceilDiv(debt * WAD, lltv) * ORACLE_PRICE_SCALE, price);
};

/** true when `minActivation`, not the debt, sets how much collateral must stay */
export const minActivationBindsWithdrawal = (
  debt: bigint,
  market: MarketLltv,
  price: bigint | undefined,
  minActivation: bigint,
) => {
  const locked = minCollateralForDebt(debt, safeLltv(market), price);
  return locked !== undefined && debt > 0n && minActivation > locked;
};

export type CollateralDepositArgs = {
  /** collateral that reaches the position: for a stETH deposit, in wstETH */
  assets: bigint;
  dust: bigint;
  /** active collateral with the activating lot */
  activeAndActivating: bigint;
  minDeposit: bigint;
  minActivation: bigint;
  /**
   * of the address that calls `supplyCollateral`: the account, or the adapter
   * for a deposit through the bundler, where it is false
   */
  hasInstantActivation: boolean;
};

export type CollateralDepositBlock = 'belowMinDeposit' | 'belowMinActivation';

/**
 * Why a collateral deposit is refused. The two cases follow the reverts of
 * `CollateralActivationLib.credit`. The form also refuses a first deposit
 * under `minActivation`, which the contract would keep as dust.
 */
export const getCollateralDepositBlock = ({
  assets,
  dust,
  activeAndActivating,
  minDeposit,
  minActivation,
  hasInstantActivation,
}: CollateralDepositArgs): CollateralDepositBlock | undefined => {
  // such an account leaves `credit` before both checks
  if (hasInstantActivation) return undefined;
  if (assets < minDeposit) return 'belowMinDeposit';
  if (assets + dust < minActivation && (dust > 0n || !activeAndActivating))
    return 'belowMinActivation';
  return undefined;
};

export type CollateralPosition = {
  active: bigint;
  activating: bigint;
  dust: bigint;
  debt: bigint;
};

/** the state of the activating lock: `unknown` without a lock deadline */
export type ActivatingLock = 'locked' | 'unlocked' | 'unknown';

export type CollateralWithdrawLimit = {
  min: bigint;
  max: bigint;
  clearsInactive: boolean;
};

/**
 * The amounts `CollateralActivationLib.debit` and the debt check accept.
 * While locked a withdrawal draws from active only. After the lock it takes
 * the inactive part (activating and dust) all at once.
 */
export const collateralWithdrawLimit = (
  { active, activating, dust, debt }: CollateralPosition,
  market: MarketLltv,
  price: bigint | undefined,
  minActivation = 0n,
  lock: ActivatingLock = 'unknown',
): CollateralWithdrawLimit => {
  const empty = { min: 0n, max: 0n, clearsInactive: false };
  const locked = minCollateralForDebt(debt, safeLltv(market), price);
  if (locked === undefined || (debt > 0n && active < minActivation))
    return empty;
  const floor = debt > 0n && minActivation > locked ? minActivation : locked;
  const fromActive = positiveDifference(active, floor);
  const inactive = activating + dust;
  if (!inactive || (activating && lock === 'locked'))
    return { ...empty, max: fromActive };
  // Without a lock deadline only amounts accepted by both debit branches are safe.
  if (activating && lock === 'unknown') {
    return fromActive >= inactive
      ? { min: inactive, max: fromActive, clearsInactive: false }
      : empty;
  }
  if (
    debt > 0n &&
    (!price ||
      debt > maxBorrow(collateralValueInLoan(active, price), market.lltv))
  )
    return empty;
  return { min: inactive, max: inactive + fromActive, clearsInactive: true };
};

export type ActivationContext = {
  timestamp: bigint;
  isFrozen: boolean;
  quorumFrontier: bigint;
  maxGuardiansQuorumDelay: bigint;
};

// The quorum fallback of `sync` counts from `activatingStart`, which has no
// getter. `unlockTime` is never earlier, so this cannot mature a lot early.
export const isActivatingMatured = (
  {
    timestamp,
    isFrozen,
    quorumFrontier,
    maxGuardiansQuorumDelay,
  }: ActivationContext,
  unlockTime: bigint,
) =>
  unlockTime > 0n &&
  !isFrozen &&
  timestamp >= unlockTime &&
  (unlockTime <= quorumFrontier ||
    timestamp >= unlockTime + maxGuardiansQuorumDelay);
