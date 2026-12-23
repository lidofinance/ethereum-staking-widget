import { applyRoundUpTxParameter } from 'modules/web3';

const ESTIMATE_RATIO_PERCENT = 105n;
// An estimate made in the block of the last market update does not include
// the interest accrual, which the mined transaction then runs.
const INTEREST_ACCRUAL_GAS = 120_000n;

/** the gas limit to sign with for an estimate of a Lend call */
export const padLendGasEstimate = (gasEstimate: bigint) =>
  applyRoundUpTxParameter(
    (gasEstimate * ESTIMATE_RATIO_PERCENT) / 100n + INTEREST_ACCRUAL_GAS,
  );
