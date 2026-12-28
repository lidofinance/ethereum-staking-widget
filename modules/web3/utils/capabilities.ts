import type { Hex } from 'viem';

/** wallet_getCapabilities result: capabilities by chain id, 0 for all */
export type CapabilitiesByChain =
  Record<number, Record<string, unknown> | undefined> | undefined;

type Capability = {
  supported?: boolean;
  status?: string;
};

export const isCapabilitySupported = (capability?: Capability) => {
  if (!capability) return false;
  return typeof capability.status === 'string'
    ? capability.status === 'supported'
    : !!capability.supported;
};

/** one chain's capabilities per EIP-5792: key `0` covers every chain */
export const mergeCapabilities = <T extends object>(
  capabilities: Record<number, T | undefined> | undefined,
  chainId: number,
): Partial<T> | undefined =>
  capabilities && { ...capabilities[0], ...capabilities[chainId] };

type AtomicBatchCapabilities = {
  atomic?: Capability;
  atomicBatch?: Capability;
};

/** one chain's `atomic`, or the legacy `atomicBatch` */
export const isAtomicBatchCapable = (capabilities?: AtomicBatchCapabilities) =>
  isCapabilitySupported(capabilities?.atomic) ||
  isCapabilitySupported(capabilities?.atomicBatch);

export const isAtomicBatchSupported = (
  capabilities: CapabilitiesByChain,
  chainId: number,
): boolean => isAtomicBatchCapable(mergeCapabilities(capabilities, chainId));

/** an EIP-7702 delegated EOA (0xef0100...) still pays its own gas */
export const isContractCode = (code: Hex | undefined) =>
  !!code && code !== '0x' && !code.startsWith('0xef0100');
