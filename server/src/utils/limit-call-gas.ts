import { isRecord } from './is-record.js';

/**
 * The most gas one relayed call may use. The largest read of the app,
 * `getClaimableEther` for MAX_SHOWN_REQUEST_PER_TYPE (1024) requests, needs
 * 17.4M on mainnet, and a mainnet transaction is held to 16.8M (EIP-7825).
 * Measure again before lowering.
 */
export const MAX_CALL_GAS = 30_000_000n;

// `linea_estimateGas` is not here: its node refuses a gas value this high and
// holds a request without one to its own limit.
const LIMITED_METHODS = ['eth_call', 'eth_estimateGas'];

const HEX_QUANTITY = /^0x[0-9a-f]+$/i;

// zero counts as no limit: some nodes read it that way
const toLimitedGas = (gas: unknown): string => {
  const requested =
    typeof gas === 'string' && HEX_QUANTITY.test(gas) ? BigInt(gas) : 0n;
  const isWithinLimit = requested > 0n && requested <= MAX_CALL_GAS;
  return `0x${(isWithinLimit ? requested : MAX_CALL_GAS).toString(16)}`;
};

/**
 * Returns the JSON-RPC call with its gas held to MAX_CALL_GAS. Without a value
 * the node would use its own limit, which is many times higher.
 */
export const limitCallGas = (call: unknown): unknown => {
  if (
    !isRecord(call) ||
    typeof call.method !== 'string' ||
    !LIMITED_METHODS.includes(call.method) ||
    !Array.isArray(call.params) ||
    !isRecord(call.params[0])
  ) {
    return call;
  }
  const [transaction, ...rest] = call.params;
  // Some nodes ignore the letter case of keys, so `gas` must be the only one.
  // Upper case also folds the long s, as those nodes do.
  const otherFields = Object.entries(transaction).filter(
    ([key]) => key.toUpperCase() !== 'GAS',
  );
  return {
    ...call,
    params: [
      {
        ...Object.fromEntries(otherFields),
        gas: toLimitedGas(transaction.gas),
      },
      ...rest,
    ],
  };
};
