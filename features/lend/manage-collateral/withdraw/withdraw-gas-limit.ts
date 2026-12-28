import { padLendGasEstimate } from 'modules/lend';

// Upper bounds of the gas the calls use. The form checks the limit the
// transaction is signed with, so both get the same padding.
const CORE_WITHDRAW_GAS = 280_000n;
const STETH_WITHDRAW_GAS = 380_000n;

/** stETH goes through the bundler, which also unwraps the collateral */
export const getLendWithdrawCollateralGasLimit = (isStEth: boolean) =>
  padLendGasEstimate(isStEth ? STETH_WITHDRAW_GAS : CORE_WITHDRAW_GAS);
