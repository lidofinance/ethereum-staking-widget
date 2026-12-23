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
