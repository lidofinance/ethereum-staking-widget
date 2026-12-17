export type { FeeEstimateTx } from './types';
export { useMaxGasPrice } from './hooks/use-max-gas-price';
// chain-explicit cost quotes, for flows that price a tx outside the dapp chain
export {
  composeMaxTxCost,
  estimateMaxFee,
  estimateTxFees,
  hasTxSpecificFees,
} from './estimate';
