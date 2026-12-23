import { TOKEN_SYMBOLS } from 'consts/tokens';

import type { LendLoanToken } from '../loan-tokens';

// Upper bounds for the gas check of the form, above the gas the calls use.
const VAULT_WITHDRAW_GAS_LIMIT = 500_000n;
const NATIVE_WITHDRAW_GAS_LIMIT = 350_000n;

/** native ETH goes through the bundler, which also unwraps it */
export const getLendWithdrawGasLimit = (token: LendLoanToken) =>
  token === TOKEN_SYMBOLS.eth
    ? NATIVE_WITHDRAW_GAS_LIMIT
    : VAULT_WITHDRAW_GAS_LIMIT;
