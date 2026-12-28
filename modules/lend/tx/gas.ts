import { applyRoundUpTxParameter } from 'modules/web3';

const ESTIMATE_RATIO_PERCENT = 105n;
// An estimate made in the block of the last market update does not include
// the interest accrual, which the mined transaction then runs.
const INTEREST_ACCRUAL_GAS = 120_000n;

// A fallback exit settles with borrowers in a loop. A borrower who repays
// between the estimate and the block adds a turn of it, with a call to the
// core and to the controller.
const SETTLEMENT_RATIO_PERCENT = 150n;

// the most gas one transaction may ask for (EIP-7825)
const TX_GAS_LIMIT_CAP = 16_777_216n;

/**
 * The gas limit to sign with for an estimate of a fallback exit. Kept under
 * the cap of a transaction, and never under the estimate.
 */
export const padLendSettlementGasEstimate = (gasEstimate: bigint) => {
  const padded = applyRoundUpTxParameter(
    (gasEstimate * SETTLEMENT_RATIO_PERCENT) / 100n + INTEREST_ACCRUAL_GAS,
  );
  if (padded <= TX_GAS_LIMIT_CAP) return padded;
  return gasEstimate > TX_GAS_LIMIT_CAP ? gasEstimate : TX_GAS_LIMIT_CAP;
};

/** the gas limit to sign with for an estimate of a Lend call */
export const padLendGasEstimate = (gasEstimate: bigint) =>
  applyRoundUpTxParameter(
    (gasEstimate * ESTIMATE_RATIO_PERCENT) / 100n + INTEREST_ACCRUAL_GAS,
  );
