import { TOKEN_SYMBOLS } from 'consts/tokens';
import { padLendGasEstimate } from 'modules/lend';

import type { LendLoanToken } from '../loan-tokens';

// Upper bounds of the gas the calls use: the vault exit was estimated at
// about 316k on mainnet. The form checks the limit the transaction is
// signed with, so both get the same padding.
const VAULT_WITHDRAW_GAS = 400_000n;
// the same exit with the bundler and the unwrap around it
const NATIVE_WITHDRAW_GAS = 500_000n;

/** native ETH goes through the bundler, which also unwraps it */
export const getLendWithdrawGasLimit = (token: LendLoanToken) =>
  padLendGasEstimate(
    token === TOKEN_SYMBOLS.eth ? NATIVE_WITHDRAW_GAS : VAULT_WITHDRAW_GAS,
  );
