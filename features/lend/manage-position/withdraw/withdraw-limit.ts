import { minBN } from 'utils/bn';

export type WithdrawLimitArgs = {
  /** the deposit of the lender in the loan token */
  supplyAssets: bigint | undefined;
  supplyShares: bigint | undefined;
  /** what the vault releases now, in assets and in shares */
  maxWithdraw: bigint | undefined;
  maxRedeem: bigint | undefined;
  /** the market has bad debt: its vault holds less than the deposits */
  hasBadDebt?: boolean;
  /** the market gives what its liquidity does not cover as collateral */
  hasFallbackExit?: boolean;
};

export type LendWithdrawLimit = {
  /** the most the form takes; undefined while it is not known */
  maxAssets: bigint | undefined;
  /** the vault releases less than the whole deposit now */
  isLimited: boolean;
  /** the form takes no more than the vault releases now */
  isCapped: boolean;
};

/**
 * The most a lender can withdraw now. The vault draws on the liquidity of
 * the market, so its limits can be under the deposit. A fallback exit takes
 * the whole deposit all the same, unless the market has bad debt. Without
 * bad debt, limits that are not read do not lower the amount: the checks
 * before the send read them. With bad debt the limits must be read first.
 */
export const getLendWithdrawLimit = ({
  supplyAssets,
  supplyShares,
  maxWithdraw,
  maxRedeem,
  hasBadDebt = false,
  hasFallbackExit = false,
}: WithdrawLimitArgs): LendWithdrawLimit => {
  if (supplyAssets === undefined)
    return { maxAssets: undefined, isLimited: false, isCapped: false };
  const areSharesRead = maxRedeem !== undefined && supplyShares !== undefined;
  // Decided by shares: the deposit in assets grows with interest, so its
  // read and the read of the vault limit can be of different blocks.
  if (areSharesRead && maxRedeem < supplyShares) {
    // what the liquidity does not cover leaves as collateral
    if (hasFallbackExit && !hasBadDebt)
      return { maxAssets: supplyAssets, isLimited: true, isCapped: false };
    return {
      maxAssets:
        maxWithdraw === undefined
          ? undefined
          : minBN(supplyAssets, maxWithdraw),
      isLimited: true,
      isCapped: true,
    };
  }
  return {
    maxAssets: !areSharesRead && hasBadDebt ? undefined : supplyAssets,
    isLimited: false,
    isCapped: false,
  };
};

type WithdrawRouteArgs = WithdrawLimitArgs & { amount: bigint };

/** how an amount leaves the vault: within its liquidity, or over it */
export type LendWithdrawRoute = 'vault' | 'fallback';

/**
 * The route of an amount. The whole deposit is judged by shares, a part of
 * it by assets, as the vault limits them. Undefined while the limits are
 * not read: the route is then not known.
 */
export const getLendWithdrawRoute = ({
  amount,
  ...limitArgs
}: WithdrawRouteArgs): LendWithdrawRoute | undefined => {
  const { supplyAssets, supplyShares, maxWithdraw, maxRedeem } = limitArgs;
  if (!limitArgs.hasFallbackExit || limitArgs.hasBadDebt) return 'vault';
  if (supplyAssets === undefined) return undefined;
  if (supplyShares === undefined || maxRedeem === undefined) return undefined;
  // as the limit decides it: by shares, which are of one block
  if (!getLendWithdrawLimit(limitArgs).isLimited) return 'vault';
  if (amount >= supplyAssets) return 'fallback';
  if (maxWithdraw === undefined) return undefined;
  return amount > maxWithdraw ? 'fallback' : 'vault';
};

type WholeDepositArgs = WithdrawLimitArgs & { amount: bigint };

/**
 * True when the amount is the whole deposit and the vault can cover it. Such
 * a withdrawal goes by shares, so no remainder of interest stays behind.
 */
export const isWholeDepositWithdrawal = ({
  amount,
  ...limitArgs
}: WholeDepositArgs) => {
  const { supplyAssets } = limitArgs;
  return (
    supplyAssets !== undefined &&
    amount >= supplyAssets &&
    !getLendWithdrawLimit(limitArgs).isLimited
  );
};
