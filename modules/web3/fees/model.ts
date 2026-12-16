import { CHAINS } from 'consts/chains';

/**
 * How a chain prices transactions. Picks the model in `models/`, which in
 * turn picks the RPC methods that give an upper bound for a tx cost.
 */
export type GasFeeModel =
  // EIP-1559 fee market, cost = gasLimit * (baseFee + tip)
  | 'ethereum'
  // EIP-1559 execution fee plus a separate L1 data fee charged on top of gas
  | 'op-stack'
  // EIP-1559 fee market, the L1 data cost is folded into the gas estimate
  | 'arbitrum'
  // Fixed base fee, the L1 data cost is folded into the priority fee that
  // linea_estimateGas returns per tx; the whole tip offered is charged
  | 'linea';

const CHAIN_FEE_MODEL: Partial<Record<number, GasFeeModel>> = {
  [CHAINS.Optimism]: 'op-stack',
  [CHAINS.OptimismSepolia]: 'op-stack',
  [CHAINS.Unichain]: 'op-stack',
  [CHAINS.UnichainSepolia]: 'op-stack',
  [CHAINS.Base]: 'op-stack',
  [CHAINS.Arbitrum]: 'arbitrum',
  [CHAINS.Linea]: 'linea',
};

// Ethereum L1 and testnets, and any chain not listed: the plain fee market
export const getGasFeeModel = (chainId?: number): GasFeeModel =>
  (chainId !== undefined && CHAIN_FEE_MODEL[chainId]) || 'ethereum';
