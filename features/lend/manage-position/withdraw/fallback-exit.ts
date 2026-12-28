import { LEND_EXIT_CHANGED } from 'modules/lend';

import { LEND_MARKET_PAUSED } from '../../consts';
import { CHECK_UNAVAILABLE } from '../../utils/direct-call-check';
import { cutAmount, SHOWN_AMOUNT_DIGITS } from '../../utils/round-amount';
import { DEPOSIT_CHANGED } from './withdraw-texts';

import type {
  LendFallbackExit,
  LendFallbackExitAnswer,
  LendFallbackExitRequest,
} from 'modules/lend';
import type { LendWithdrawRoute } from './withdraw-limit';

const BASIS_POINTS = 10_000n;
// how far from what the form showed a part of the exit may come out
const EXIT_TOLERANCE_BP = 10n;

export const LIQUIDITY_CHANGED =
  'The liquidity of the market changed. Check the amount and try again.';

const lessTolerance = (value: bigint) =>
  (value * (BASIS_POINTS - EXIT_TOLERANCE_BP)) / BASIS_POINTS;

type ExitRequestArgs = {
  amount: bigint;
  /** the amount is the whole deposit of the lender */
  isWholeDeposit: boolean;
};

/** the whole deposit leaves by its shares, so no remainder stays behind */
export const getFallbackExitRequest = ({
  amount,
  isWholeDeposit,
}: ExitRequestArgs): LendFallbackExitRequest =>
  isWholeDeposit ? { kind: 'all' } : { kind: 'assets', assets: amount };

/**
 * The least the exit may give for the transaction to go through, from the
 * exit the form showed: the value of both parts together in the loan token,
 * and the shares burned. Never zero: a zero turns a minimum off.
 */
export const getFallbackExitMinimums = (shown: LendFallbackExit) => ({
  minExitAssets: lessTolerance(shown.loanAssets + shown.debtCanceled) || 1n,
  minSharesBurned: lessTolerance(shown.sharesBurned) || 1n,
});

/**
 * True when an exit read later differs from the one the form showed by more
 * than the tolerance: less in either token, less in their value together,
 * or other shares burned. The user then agrees to the new figures first.
 */
export const hasFallbackExitMoved = (
  shown: LendFallbackExit,
  fresh: LendFallbackExit,
) => {
  const { minExitAssets, minSharesBurned } = getFallbackExitMinimums(shown);
  return (
    fresh.loanAssets < lessTolerance(shown.loanAssets) ||
    fresh.collateralSeized < lessTolerance(shown.collateralSeized) ||
    fresh.loanAssets + fresh.debtCanceled < minExitAssets ||
    fresh.sharesBurned < minSharesBurned ||
    // more of the deposit leaves than the form said
    lessTolerance(fresh.sharesBurned) > shown.sharesBurned
  );
};

type ExitMarketAtSendArgs = {
  isPaused: boolean;
  /** undefined when the market could not say */
  hasBadDebt: boolean | undefined;
  /** the route of the amount by the limits of now; undefined when unread */
  routeNow: LendWithdrawRoute | undefined;
  badDebtMessage: string;
};

/**
 * Why the market of now does not take the exit; none when it does. What is
 * not read stops it too: a step is not sent for an exit that was not checked.
 */
export const getFallbackExitMarketRefusal = ({
  isPaused,
  hasBadDebt,
  routeNow,
  badDebtMessage,
}: ExitMarketAtSendArgs) => {
  if (isPaused) return LEND_MARKET_PAUSED;
  if (hasBadDebt) return badDebtMessage;
  if (hasBadDebt === undefined || routeNow === undefined)
    return CHECK_UNAVAILABLE;
  // the vault covers the amount by itself: it does not go over the liquidity
  return routeNow === 'fallback' ? undefined : LIQUIDITY_CHANGED;
};

type ExitAtSendArgs = {
  request: LendFallbackExitRequest;
  /** the exit the form showed for the amount */
  shownExit: LendFallbackExit;
  /** what the vault answers right before the send */
  answerNow: LendFallbackExitAnswer;
};

/** the exit to send, or why the answer of now does not match the form */
export const checkFallbackExitAtSend = ({
  request,
  shownExit,
  answerNow,
}: ExitAtSendArgs):
  | { exit: LendFallbackExit; refusal?: undefined }
  | { exit?: undefined; refusal: string } => {
  if (answerNow.status === 'refused') return { refusal: answerNow.message };
  const { exit } = answerNow;
  // the whole deposit: the one the form showed, not another
  if (request.kind === 'all' && exit.shares !== shownExit.shares)
    return { refusal: DEPOSIT_CHANGED };
  return hasFallbackExitMoved(shownExit, exit)
    ? { refusal: LEND_EXIT_CHANGED }
    : { exit };
};

type ExitDepositArgs = {
  exit: LendFallbackExit;
  /** the deposit of the lender as the form shows it */
  supplyAssets: bigint;
  supplyShares: bigint;
  loanDecimals: number;
};

/**
 * What the exit leaves of the deposit. The vault can burn less than it is
 * asked to: the rest of the request stays in the position. It is reported
 * when it shows at the digits of the page.
 */
export const getDepositAfterFallbackExit = ({
  exit,
  supplyAssets,
  supplyShares,
  loanDecimals,
}: ExitDepositArgs) => {
  // priced by the deposit the form shows, not by a read of its own
  const toAssets = (shares: bigint) =>
    supplyShares > 0n ? (supplyAssets * shares) / supplyShares : 0n;
  const sharesLeft =
    supplyShares > exit.sharesBurned ? supplyShares - exit.sharesBurned : 0n;
  const unfilled = toAssets(
    exit.shares > exit.sharesBurned ? exit.shares - exit.sharesBurned : 0n,
  );
  return {
    depositAfter: toAssets(sharesLeft),
    /** asked for and not withdrawn; undefined when there is none to show */
    unfilled:
      cutAmount(unfilled, loanDecimals, SHOWN_AMOUNT_DIGITS) > 0n
        ? unfilled
        : undefined,
  };
};

type ExitPreviewStateArgs = {
  hasWallet: boolean;
  amount: bigint | null;
  /** the deposit of the lender; undefined when it is not read */
  supplyAssets: bigint | undefined;
  /** undefined when the limits of the vault are not read */
  route: LendWithdrawRoute | undefined;
  areLimitsLoading: boolean;
  /** the vault is asked about this amount, not about an earlier one */
  isRequested: boolean;
  answer: LendFallbackExitAnswer | undefined;
  /** the read of the exit failed and is not tried now */
  hasReadFailed: boolean;
};

/** what the form knows about the exit of its amount */
export type FallbackExitPreviewState =
  // the amount stays within the liquidity, or the form refuses it by itself
  | { status: 'none' }
  // the route or the exit is being read
  | { status: 'pending' }
  // the node did not say what the exit gives
  | { status: 'unavailable' }
  | { status: 'refused'; message: string }
  | { status: 'ready'; exit: LendFallbackExit };

/**
 * The state of the exit preview. Limits that stay unread after their read
 * do not hold the form: the amount is then taken as one the vault covers,
 * and the checks before the send read the limits again.
 */
export const getFallbackExitPreviewState = ({
  hasWallet,
  amount,
  supplyAssets,
  route,
  areLimitsLoading,
  isRequested,
  answer,
  hasReadFailed,
}: ExitPreviewStateArgs): FallbackExitPreviewState => {
  if (!hasWallet || !amount) return { status: 'none' };
  if (route === undefined)
    return { status: areLimitsLoading ? 'pending' : 'none' };
  // an amount over the deposit is refused by the form, not sent to the vault
  const isWithinDeposit = supplyAssets !== undefined && amount <= supplyAssets;
  if (route === 'vault' || !isWithinDeposit) return { status: 'none' };
  if (!isRequested) return { status: 'pending' };
  if (answer?.status === 'refused')
    return { status: 'refused', message: answer.message };
  if (answer) return { status: 'ready', exit: answer.exit };
  return { status: hasReadFailed ? 'unavailable' : 'pending' };
};
