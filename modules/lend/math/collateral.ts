import { ceilDiv, ORACLE_PRICE_SCALE, positiveDifference, WAD } from './units';

type MarketLltv = { lltv: bigint; liquidationBuffer?: bigint };

export const safeLltv = ({
  lltv,
  liquidationBuffer = WAD / 100n,
}: MarketLltv) => positiveDifference(lltv, liquidationBuffer);

export const collateralValueInLoan = (collateral: bigint, price: bigint) =>
  (collateral * price) / ORACLE_PRICE_SCALE;

export const maxBorrow = (collateralValue: bigint, lltv: bigint) =>
  (collateralValue * lltv) / WAD;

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

export const ltvWad = (
  debt: bigint | undefined,
  collateralValue: bigint | undefined,
) =>
  debt === 0n
    ? 0n
    : debt === undefined || !collateralValue
      ? undefined
      : ceilDiv(debt * WAD, collateralValue);

export const healthFactorHundredths = (
  collateralValue: bigint,
  lltv: bigint,
  debt: bigint,
) => (debt === 0n ? undefined : (collateralValue * lltv * 100n) / (debt * WAD));

export const liquidationIncentiveFactor = (lltv: bigint) => {
  const cursor = (3n * WAD) / 10n;
  const cap = (115n * WAD) / 100n;
  const factor = (WAD * WAD) / (WAD - (cursor * (WAD - lltv)) / WAD);
  return factor < cap ? factor : cap;
};

// Invert both floors of the core's _isHealthy, in reverse order.
export const minCollateralForDebt = (
  debt: bigint,
  lltv: bigint,
  price: bigint | undefined,
) => {
  if (debt === 0n) return 0n;
  if (!lltv || !price) return undefined;
  return ceilDiv(ceilDiv(debt * WAD, lltv) * ORACLE_PRICE_SCALE, price);
};

type CollateralPosition = {
  active: bigint;
  activating: bigint;
  dust: bigint;
  debt: bigint;
};

export const collateralWithdrawLimit = (
  { active, activating, dust, debt }: CollateralPosition,
  market: MarketLltv,
  price: bigint | undefined,
  minActivation = 0n,
  lock: 'locked' | 'unlocked' | 'unknown' = 'unknown',
) => {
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

export const minCollateralDeposit = (
  dust: bigint,
  minDeposit: bigint,
  minActivation: bigint,
  instant: boolean,
) => {
  if (instant) return 1n;
  const resolveDust = dust > 0n ? minActivation - dust : 0n;
  if (resolveDust > minDeposit) return resolveDust;
  return minDeposit > 0n ? minDeposit : 1n;
};

type ActivationContext = {
  timestamp: bigint;
  isFrozen: boolean;
  quorumFrontier: bigint;
  maxGuardiansQuorumDelay: bigint;
};

// No getter exposes activatingStart. Counting from unlockTime cannot mature a lot early.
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

export const healthLabel = (
  debt: bigint | undefined,
  collateralValue: bigint | undefined,
  lltv: bigint,
) => {
  if (debt === 0n) return 'Safe';
  if (debt === undefined || collateralValue === undefined) return;
  const limit = collateralValue * lltv;
  if (debt * WAD * 2n < limit) return 'Safe';
  if (debt * WAD * 5n < limit * 4n) return 'Moderate';
  return 'Risky';
};
