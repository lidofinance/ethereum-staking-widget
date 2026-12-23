type SupplyCapNoticeArgs = {
  amount: bigint | null;
  /** what the wallet can spend on the deposit; undefined when it is not read */
  spendableBalance: bigint | undefined;
  /** the room Max stops at; undefined when it is not read */
  depositRoom: bigint | undefined;
  isPaused: boolean | undefined;
};

/**
 * True when the room of the market, not the wallet, limits the amount: the
 * market is full, or the amount reached a room that is below the balance.
 */
export const isLimitedBySupplyCap = ({
  amount,
  spendableBalance,
  depositRoom,
  isPaused,
}: SupplyCapNoticeArgs) => {
  // a paused vault also reports no room, which is not a cap
  if (isPaused || depositRoom === undefined) return false;
  if (depositRoom === 0n) return true;
  if (amount === null || amount < depositRoom) return false;
  return spendableBalance === undefined || depositRoom < spendableBalance;
};
