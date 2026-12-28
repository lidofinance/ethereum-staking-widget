import { LEND_MARKET_PAUSED, LEND_POSITION_UNAVAILABLE } from '../consts';
import { SHOWN_AMOUNT_DIGITS, cutAmount } from '../utils/round-amount';

export const EXCEEDS_DEBT = 'Amount exceeds your debt';
export const NOTHING_TO_REPAY = 'There is no debt to repay.';
export const DEBT_CHANGED =
  'Your debt changed. Check the amount and try again.';
export const BALANCE_CHANGED =
  'Your balance changed. Check the amount and try again.';
export const BALANCE_TOO_LOW =
  'Your balance does not cover the debt with its interest. Try a smaller amount.';
export const GAS_NOT_PRICED =
  'Could not price the transaction. Try again in a moment.';

// The whole debt goes by its shares, so the loan the core takes is the debt
// at the block. The budget has this much room for the interest until then.
const INTEREST_ROOM_DIVISOR = 1000n;

/** the debt with the room for the interest that accrues until the block */
const withInterestRoom = (debt: bigint) =>
  debt + debt / INTEREST_ROOM_DIVISOR + 1n;

/**
 * The budget of a whole repay. An allowance left by an approval already
 * made is the budget while it keeps half of the interest room, so a repeated
 * repay does not ask for the approval again.
 */
const getWholeRepayBudget = (debt: bigint, allowance: bigint | undefined) => {
  const padded = withInterestRoom(debt);
  const reusableFrom = debt + debt / (INTEREST_ROOM_DIVISOR * 2n) + 1n;
  return allowance !== undefined &&
    allowance >= reusableFrom &&
    allowance < padded
    ? allowance
    : padded;
};

/** how much of the debt a repay takes */
type RepayAmount =
  /** a part of the debt, exactly this much */
  | { kind: 'assets'; assets: bigint }
  /** the whole debt, whatever it is at the block */
  | { kind: 'all'; shares: bigint };

export type RepayToSend = {
  amount: RepayAmount;
  /** the most the repay may take from the wallet */
  budget: bigint;
};

type ChosenWholeDebtArgs = {
  amount: bigint | null;
  /** the debt the form shows; undefined when it is not read */
  debt: bigint | undefined;
  /** what the wallet can spend on the repay; undefined when it is not read */
  payable: bigint | undefined;
  loanDecimals: number;
};

/**
 * The debt the user chose to repay whole, when the amount says so: it is
 * the debt itself, or the debt as the page writes it, cut to the shown
 * digits, and the wallet covers the debt. None for any other amount.
 */
export const getChosenWholeDebt = ({
  amount,
  debt,
  payable,
  loanDecimals,
}: ChosenWholeDebtArgs) => {
  if (!amount || !debt || payable === undefined || payable < debt)
    return undefined;
  const writtenDebt = cutAmount(debt, loanDecimals, SHOWN_AMOUNT_DIGITS);
  return amount === debt || amount === writtenDebt ? debt : undefined;
};

/**
 * True while the debt is still the one the user chose to repay whole: it
 * may have grown by its interest, not by more. A debt that grew further is
 * another debt, and the amount of the form is then a part of it.
 */
export const isChosenWholeDebt = (
  chosenWholeDebt: bigint | null | undefined,
  debt: bigint | undefined,
): chosenWholeDebt is bigint =>
  !!chosenWholeDebt && !!debt && debt <= withInterestRoom(chosenWholeDebt);

type RepayAtSendArgs = {
  /** the amount the form showed */
  amount: bigint;
  /** the debt the user chose to repay whole; none for a part of the debt */
  chosenWholeDebt: bigint | undefined;
  /** the position right before the send; undefined when it is not read */
  debt: bigint | undefined;
  borrowShares: bigint;
  /** the balance of the token the repay is funded with; undefined when not read */
  balance: bigint | undefined;
  /**
   * The ETH set aside for the gas of a repay in native ETH; 0 for a token.
   * Undefined when the gas is not priced.
   */
  gasReserve: bigint | undefined;
  /** what the core may already take of the token; none for native ETH */
  allowance?: bigint;
  isPaused: boolean;
};

type CheckedRepay =
  | { repay: RepayToSend; refusal?: undefined }
  | { repay?: undefined; refusal: string };

/**
 * The repay the transaction makes, by the state right before it. A part of
 * the debt goes exactly as the form showed it. The whole debt goes by its
 * shares with a budget for the interest until the block, so no debt is
 * left; what the budget does not use stays with the account. A debt that
 * grew by more than that interest since the user chose it is refused.
 */
export const checkRepayAtSend = ({
  amount,
  chosenWholeDebt,
  debt,
  borrowShares,
  balance,
  gasReserve,
  allowance,
  isPaused,
}: RepayAtSendArgs): CheckedRepay => {
  if (isPaused) return { refusal: LEND_MARKET_PAUSED };
  if (debt === undefined || balance === undefined)
    return { refusal: LEND_POSITION_UNAVAILABLE };
  if (!debt || !borrowShares) return { refusal: NOTHING_TO_REPAY };
  const reserve = gasReserve ?? 0n;
  const spendable = balance > reserve ? balance - reserve : 0n;

  if (chosenWholeDebt === undefined) {
    // more than the debt cannot be repaid by assets
    if (amount > debt) return { refusal: DEBT_CHANGED };
    if (amount > spendable) return { refusal: BALANCE_CHANGED };
    return {
      repay: { amount: { kind: 'assets', assets: amount }, budget: amount },
    };
  }

  if (!isChosenWholeDebt(chosenWholeDebt, debt))
    return { refusal: DEBT_CHANGED };
  // the budget is cut to what the wallet keeps for the gas, so it must be known
  if (gasReserve === undefined) return { refusal: GAS_NOT_PRICED };
  const wanted = getWholeRepayBudget(debt, allowance);
  const budget = wanted < spendable ? wanted : spendable;
  if (budget < debt) return { refusal: BALANCE_TOO_LOW };
  return { repay: { amount: { kind: 'all', shares: borrowShares }, budget } };
};
