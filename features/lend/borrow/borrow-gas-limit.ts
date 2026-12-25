import { TOKEN_SYMBOLS } from 'consts/tokens';
import { padLendGasEstimate } from 'modules/lend';

import type { LendLoanToken } from '../manage-position/loan-tokens';

// Upper bounds of the gas the calls use. The form checks the limit the
// transaction is signed with, so both get the same padding.
const CORE_BORROW_GAS = 350_000n;
const NATIVE_BORROW_GAS = 380_000n;

/** native ETH goes through the bundler, which also unwraps the loan */
export const getLendBorrowGasLimit = (token: LendLoanToken) =>
  padLendGasEstimate(
    token === TOKEN_SYMBOLS.eth ? NATIVE_BORROW_GAS : CORE_BORROW_GAS,
  );
