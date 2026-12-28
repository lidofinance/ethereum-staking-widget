import { TOKEN_SYMBOLS } from 'consts/tokens';
import { padLendGasEstimate, padLendSettlementGasEstimate } from 'modules/lend';

import type { LendLoanToken } from '../loan-tokens';

// Upper bounds of the gas the calls use: the vault exit was estimated at
// about 316k on mainnet. The form checks the limit the transaction is
// signed with, so both get the same padding.
const VAULT_WITHDRAW_GAS = 400_000n;
// the same exit with the bundler and the unwrap around it
const NATIVE_WITHDRAW_GAS = 500_000n;

// A fallback exit settles with borrowers in a loop: its gas grows with the
// number of them. It always goes through the bundler.
const FALLBACK_EXIT_GAS = 1_500_000n;
const NATIVE_FALLBACK_EXIT_GAS = 1_750_000n;

/** native ETH goes through the bundler, which also unwraps it */
export const getLendWithdrawGasLimit = (
  token: LendLoanToken,
  isFallbackExit = false,
) => {
  const isNative = token === TOKEN_SYMBOLS.eth;
  if (isFallbackExit)
    return padLendSettlementGasEstimate(
      isNative ? NATIVE_FALLBACK_EXIT_GAS : FALLBACK_EXIT_GAS,
    );
  return padLendGasEstimate(
    isNative ? NATIVE_WITHDRAW_GAS : VAULT_WITHDRAW_GAS,
  );
};
