import { padLendGasEstimate } from 'modules/lend';

// Upper bounds of the gas the calls use. The form checks the limit the
// transaction is signed with, so both get the same padding.
const CORE_SUPPLY_GAS = 230_000n;
const STETH_SUPPLY_GAS = 380_000n;

/** stETH goes through the bundler, which also wraps it */
export const getLendSupplyCollateralGasLimit = (isStEth: boolean) =>
  padLendGasEstimate(isStEth ? STETH_SUPPLY_GAS : CORE_SUPPLY_GAS);
