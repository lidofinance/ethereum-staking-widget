const ESTIMATE_METHODS = ['eth_estimateGas', 'linea_estimateGas'];
// the transaction and the block; a third param would replace contract state
const MAX_ESTIMATE_PARAMS = 2;

export type GasEstimateGuard = (call: unknown, chainId: number) => boolean;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Tells whether a JSON-RPC call is a gas estimate that must not go upstream.
 * An estimate runs contract code like `eth_call` does, so it is limited to the
 * same contracts. Any other method is not refused here.
 */
export const createGasEstimateGuard = (
  allowedAddresses: Record<number, readonly string[]>,
): GasEstimateGuard => {
  const allowlistByChain = new Map(
    Object.entries(allowedAddresses).map(([chainId, addresses]) => [
      Number(chainId),
      new Set(addresses.map((address) => address.toLowerCase())),
    ]),
  );

  const isEstimateAllowed = (params: unknown, chainId: number): boolean => {
    if (!Array.isArray(params) || params.length > MAX_ESTIMATE_PARAMS) {
      return false;
    }
    const transaction: unknown = params[0];
    if (!isRecord(transaction)) return false;
    // some nodes ignore the letter case of keys, so `to` must be the only one
    const targetKeys = Object.keys(transaction).filter(
      (key) => key.toLowerCase() === 'to',
    );
    const { to: target } = transaction;
    return (
      targetKeys.length === 1 &&
      typeof target === 'string' &&
      !!allowlistByChain.get(chainId)?.has(target.toLowerCase())
    );
  };

  return (call, chainId) =>
    isRecord(call) &&
    typeof call.method === 'string' &&
    ESTIMATE_METHODS.includes(call.method) &&
    !isEstimateAllowed(call.params, chainId);
};
