import { TOKEN_SYMBOLS } from 'consts/tokens';

import type { LendDepositToken } from './deposit-tokens';

// Upper bounds for the gas reserve of the form, above the gas the calls use.
const VAULT_DEPOSIT_GAS_LIMIT = 300_000n;
const NATIVE_DEPOSIT_GAS_LIMIT = 400_000n;

/** native ETH goes through the bundler, which also wraps it */
export const getLendDepositGasLimit = (token: LendDepositToken) =>
  token === TOKEN_SYMBOLS.eth
    ? NATIVE_DEPOSIT_GAS_LIMIT
    : VAULT_DEPOSIT_GAS_LIMIT;
