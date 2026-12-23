import { minBN } from 'utils/bn';

export type WithdrawLimitArgs = {
  /** the deposit of the lender in the loan token */
  supplyAssets: bigint | undefined;
  supplyShares: bigint | undefined;
  /** what the vault pays out now, in assets and in shares */
  maxWithdraw: bigint | undefined;
  maxRedeem: bigint | undefined;
  /** the market has bad debt: its vault pays out less than the deposits */
  hasBadDebt?: boolean;
};

export type LendWithdrawLimit = {
  /** the most the form takes; undefined while it is not known */
  maxAssets: bigint | undefined;
  /** the vault pays out less than the whole deposit now */
  isLimited: boolean;
};

/**
 * The most a lender can withdraw now. The vault pays from the liquidity of
 * the market, so its limits can be under the deposit. Without bad debt,
 * limits that are not read do not lower the amount: the dry run before the
 * send still checks it. With bad debt the limits must be read first.
 */
export const getLendWithdrawLimit = ({
  supplyAssets,
  supplyShares,
  maxWithdraw,
  maxRedeem,
  hasBadDebt = false,
}: WithdrawLimitArgs): LendWithdrawLimit => {
  if (supplyAssets === undefined)
    return { maxAssets: undefined, isLimited: false };
  const areSharesRead = maxRedeem !== undefined && supplyShares !== undefined;
  // Decided by shares: the deposit in assets grows with interest, so its
  // read and the read of the vault limit can be of different blocks.
  if (areSharesRead && maxRedeem < supplyShares) {
    return {
      maxAssets:
        maxWithdraw === undefined
          ? undefined
          : minBN(supplyAssets, maxWithdraw),
      isLimited: true,
    };
  }
  return {
    maxAssets: !areSharesRead && hasBadDebt ? undefined : supplyAssets,
    isLimited: false,
  };
};

type WholeDepositArgs = WithdrawLimitArgs & { amount: bigint };

/**
 * True when the amount is the whole deposit and the vault can pay it. Such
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
