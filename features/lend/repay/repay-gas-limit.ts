import { TOKEN_SYMBOLS } from 'consts/tokens';
import { padLendGasEstimate } from 'modules/lend';
import { composeMaxTxCost } from 'modules/web3';

import type { LendLoanToken } from '../manage-position/loan-tokens';

// Upper bounds of the gas the calls use. The form reserves the limit the
// transaction is signed with, so both get the same padding.
const CORE_REPAY_GAS = 220_000n;
const NATIVE_REPAY_GAS = 420_000n;

/** native ETH goes through the bundler, which also wraps it */
export const getLendRepayGasLimit = (token: LendLoanToken) =>
  padLendGasEstimate(
    token === TOKEN_SYMBOLS.eth ? NATIVE_REPAY_GAS : CORE_REPAY_GAS,
  );

/** the most a repay costs in gas; undefined until the gas is priced */
export const getLendRepayGasCost = (
  token: LendLoanToken,
  maxGasPrice: bigint | undefined,
) =>
  composeMaxTxCost({
    gasLimit: getLendRepayGasLimit(token),
    maxGasPrice,
    isTxFeesNeeded: false,
  });
