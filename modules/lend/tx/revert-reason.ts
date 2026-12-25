import { ContractFunctionRevertedError, isHex, type Hex } from 'viem';

import { LEND_ERRORS_ABI } from '../abi/errors';

const UNHEALTHY_POSITION = 'Position would become unhealthy';
const THRESHOLD_NOT_REACHED = 'Maturation threshold not reached';
const SUPPLY_CAP_CHANGED = 'Supply cap changed';
export const LEND_EXIT_CHANGED =
  'The amounts you receive changed. Check them and try again.';
const NOTHING_TO_SETTLE = 'Nothing can be withdrawn over the liquidity now';

const REVERT_MESSAGES: Record<string, string> = {
  'insufficient collateral': UNHEALTHY_POSITION,
  InsufficientActiveCollateral: UNHEALTHY_POSITION,
  'insufficient liquidity': 'Not enough liquidity in the market',
  MarketIsFrozen: 'The market is frozen',
  ResumedExpected: 'The market is paused',
  AddressBanned: "This address can't use the market",
  // usually another deposit or a lowered cap between the form and the block
  SupplyCapExceeded: SUPPLY_CAP_CHANGED,
  ERC4626ExceededMaxDeposit: SUPPLY_CAP_CHANGED,
  PositionAccountingMismatch: 'The amount exceeds your position',
  DepositTooSmall: THRESHOLD_NOT_REACHED,
  SettlementBadDebt:
    'Fallback exit is unavailable because this market has bad debt. You can withdraw up to the available liquidity.',
  DustNotResolved: THRESHOLD_NOT_REACHED,
  // the minimums of a fallback exit, set from what the form showed
  ExitBelowMinimum: LEND_EXIT_CHANGED,
  BurnBelowMinimum: LEND_EXIT_CHANGED,
  'settlement disabled': 'Fallback exit is not enabled in this market',
  NothingSettled: NOTHING_TO_SETTLE,
  ZeroMorphoSupplyShares: NOTHING_TO_SETTLE,
};

// The transfer guard of the core, the OpenZeppelin 5 errors and the string
// reverts of wstETH and stETH: the wallet lacks the balance or the allowance.
const BALANCE_OR_ALLOWANCE_REVERTS = [
  'transferFrom reverted',
  'transferFrom returned false',
  'ERC20InsufficientBalance',
  'ERC20InsufficientAllowance',
  'SafeERC20FailedOperation',
  'ERC20: transfer amount exceeds balance',
  'ERC20: transfer amount exceeds allowance',
  'ERC20: insufficient allowance',
  'BALANCE_EXCEEDED',
  'ALLOWANCE_EXCEEDED',
];

// A revert string comes from a contract or an RPC the app does not control.
// It is shown only when it is short plain text: no links, no hidden characters.
const SHOWN_REASON = /^[A-Za-z0-9 _:,()'-]{1,80}$/;

// the limit also stops a `cause` chain that points back to itself
const MAX_CAUSE_DEPTH = 5;

const getCauseChain = (error: unknown) => {
  const chain: object[] = [];
  let current = error;
  while (
    chain.length < MAX_CAUSE_DEPTH &&
    current &&
    typeof current === 'object'
  ) {
    chain.push(current);
    current = 'cause' in current ? current.cause : undefined;
  }
  return chain;
};

const REVERT_PREFIX = /^(execution reverted|reverted)\s*:?\s*/i;
const MAX_REASON_LENGTH = 120;
const HEX_BLOB = /0x[0-9a-f]{16,}/i;
// what some RPCs send in place of a revert string
const NON_REASONS = [
  'internal json-rpc error',
  'an internal error was received',
  'rpc upstream rejected the request',
];

const normalizeReason = (reason: string | undefined) => {
  const trimmedReason = reason?.replace(REVERT_PREFIX, '').trim();
  if (!trimmedReason || trimmedReason.length > MAX_REASON_LENGTH) return;
  if (HEX_BLOB.test(trimmedReason)) return;
  const lowerReason = trimmedReason.toLowerCase();
  if (NON_REASONS.some((nonReason) => lowerReason.includes(nonReason))) return;
  return trimmedReason;
};

// a selector at least
const MIN_REVERT_DATA_LENGTH = 10;

const isRevertData = (value: unknown): value is Hex =>
  isHex(value) && value.length >= MIN_REVERT_DATA_LENGTH;

const getDecodedReason = (revert: ContractFunctionRevertedError) => {
  const errorName = revert.data?.errorName;
  if (!errorName) return;
  if (errorName === 'Error' || errorName === 'Panic') {
    return normalizeReason(revert.reason);
  }
  return errorName;
};

// viem decodes the data here, with its readable reasons for Panic codes
const decodeRevertData = (data: Hex) =>
  getDecodedReason(
    new ContractFunctionRevertedError({
      abi: LEND_ERRORS_ABI,
      data,
      functionName: '',
    }),
  );

const getRawRevertData = (errorInChain: object) => {
  if ('data' in errorInChain) {
    const { data } = errorInChain;
    if (isRevertData(data)) return data;
    if (data && typeof data === 'object' && 'data' in data) {
      return isRevertData(data.data) ? data.data : undefined;
    }
  }
  if (
    'revertReason' in errorInChain &&
    isRevertData(errorInChain.revertReason)
  ) {
    return errorInChain.revertReason;
  }
};

/**
 * The name of the custom error or the revert string of a failed call. viem
 * decodes with the ABI of the called function only, so the raw data is decoded
 * again with the Lend errors: a revert of another contract in the call reads too.
 */
export const findLendRevertReason = (error: unknown): string | undefined => {
  for (const errorInChain of getCauseChain(error)) {
    if (errorInChain instanceof ContractFunctionRevertedError) {
      // without revert data viem puts the RPC message into `reason`
      const reason =
        getDecodedReason(errorInChain) ??
        (isRevertData(errorInChain.raw)
          ? decodeRevertData(errorInChain.raw)
          : undefined);
      if (reason) return reason;
      continue;
    }
    const rawRevertData = getRawRevertData(errorInChain);
    const reason = rawRevertData && decodeRevertData(rawRevertData);
    if (reason) return reason;
  }
};

/** the text a form shows for a revert reason; `tokenSymbol` names the token the call moves */
export const getLendRevertMessage = (reason: string, tokenSymbol?: string) => {
  if (BALANCE_OR_ALLOWANCE_REVERTS.includes(reason)) {
    return tokenSymbol
      ? `Insufficient ${tokenSymbol} balance or allowance`
      : 'Insufficient balance or allowance';
  }
  if (Object.hasOwn(REVERT_MESSAGES, reason)) return REVERT_MESSAGES[reason];
  return SHOWN_REASON.test(reason)
    ? `Transaction would fail: ${reason}`
    : 'Transaction would fail';
};
