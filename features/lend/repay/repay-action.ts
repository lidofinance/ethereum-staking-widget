type RepayActionArgs = {
  amount: bigint | null;
  collateralAmount: bigint | null;
};

/** what the transaction of the form does */
type RepayAction = 'repay' | 'withdraw' | 'both';

/** a repay, a collateral withdrawal, or both: by the amounts that are set */
export const getRepayAction = ({
  amount,
  collateralAmount,
}: RepayActionArgs): RepayAction => {
  if (!collateralAmount) return 'repay';
  return amount ? 'both' : 'withdraw';
};

type RepayActionTexts = {
  /** on the submit button */
  button: string;
  /** in "… is not possible" of the form */
  operation: string;
};

export const REPAY_ACTION_TEXTS: Record<RepayAction, RepayActionTexts> = {
  repay: { button: 'Repay', operation: 'repay' },
  withdraw: { button: 'Withdraw collateral', operation: 'withdraw collateral' },
  both: {
    button: 'Repay & Withdraw collateral',
    operation: 'repay and withdraw collateral',
  },
};
