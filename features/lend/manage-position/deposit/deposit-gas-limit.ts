import { TOKEN_SYMBOLS } from 'consts/tokens';
import { padLendGasEstimate } from 'modules/lend';

import type { LendLoanToken } from '../loan-tokens';

// Upper bounds of the gas the calls use. The form reserves the limit the
// transaction is signed with, so both get the same padding.
const VAULT_DEPOSIT_GAS = 300_000n;
const NATIVE_DEPOSIT_GAS = 400_000n;

/** native ETH goes through the bundler, which also wraps it */
export const getLendDepositGasLimit = (token: LendLoanToken) =>
  padLendGasEstimate(
    token === TOKEN_SYMBOLS.eth ? NATIVE_DEPOSIT_GAS : VAULT_DEPOSIT_GAS,
  );
