import { TOKEN_SYMBOLS } from 'consts/tokens';
import { padLendGasEstimate } from 'modules/lend';
import { composeMaxTxCost } from 'modules/web3';

import type { LendLoanToken } from '../manage-position/loan-tokens';

// Upper bounds of the gas the calls use. The form reserves the limit the
// transaction is signed with, so both get the same padding.
const CORE_REPAY_GAS = 220_000n;
// a repay through the bundler, with or without a collateral withdrawal
const BUNDLED_REPAY_GAS = 420_000n;

/** native ETH and a repay with a withdrawal go through the bundler */
export const getLendRepayGasLimit = (
  token: LendLoanToken,
  hasCollateral = false,
) =>
  padLendGasEstimate(
    token === TOKEN_SYMBOLS.eth || hasCollateral
      ? BUNDLED_REPAY_GAS
      : CORE_REPAY_GAS,
  );

/** the most a repay costs in gas; undefined until the gas is priced */
export const getLendRepayGasCost = (
  token: LendLoanToken,
  maxGasPrice: bigint | undefined,
  hasCollateral = false,
) =>
  composeMaxTxCost({
    gasLimit: getLendRepayGasLimit(token, hasCollateral),
    maxGasPrice,
    isTxFeesNeeded: false,
  });
