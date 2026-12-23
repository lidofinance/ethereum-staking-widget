import { minBN } from 'utils/bn';

type WithdrawLimitArgs = {
  /** the deposit of the lender in the loan token */
  supplyAssets: bigint | undefined;
  supplyShares: bigint | undefined;
  /** what the vault pays out now, in assets and in shares */
  maxWithdraw: bigint | undefined;
  maxRedeem: bigint | undefined;
};

export type LendWithdrawLimit = {
  /** the most the form takes; undefined until the deposit is read */
  maxAssets: bigint | undefined;
  /** the vault pays out less than the whole deposit now */
  isLimited: boolean;
};

/**
 * The most a lender can withdraw now. The vault pays from the liquidity of
 * the market, so its limits can be under the deposit. Limits that are not
 * read do not lower the amount: the dry run before the send still checks it.
 */
export const getLendWithdrawLimit = ({
  supplyAssets,
  supplyShares,
  maxWithdraw,
  maxRedeem,
}: WithdrawLimitArgs): LendWithdrawLimit => {
  if (supplyAssets === undefined)
    return { maxAssets: undefined, isLimited: false };
  // Decided by shares: the deposit in assets grows with interest, so its
  // read and the read of the vault limit can be of different blocks.
  const isLimited =
    maxRedeem !== undefined &&
    supplyShares !== undefined &&
    maxRedeem < supplyShares;
  return {
    maxAssets: isLimited ? minBN(supplyAssets, maxWithdraw) : supplyAssets,
    isLimited,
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
