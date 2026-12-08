import type { Hex } from 'viem';

/** wallet_getCapabilities result: capabilities by chain id, 0 for all */
export type CapabilitiesByChain =
  Record<number, Record<string, unknown> | undefined> | undefined;

type Capability = {
  supported?: boolean;
  status?: string;
};

const isCapabilitySupported = (capability?: Capability) => {
  if (!capability) return false;
  return typeof capability.status === 'string'
    ? capability.status === 'supported'
    : !!capability.supported;
};

/**
 * useAA's rule for a given chain: `atomic` or legacy `atomicBatch`; key `0`
 * covers every chain
 */
export const isAtomicBatchSupported = (
  capabilities: CapabilitiesByChain,
  chainId: number,
): boolean => {
  if (!capabilities) return false;
  const merged = { ...capabilities[0], ...capabilities[chainId] } as {
    atomic?: Capability;
    atomicBatch?: Capability;
  };
  return (
    isCapabilitySupported(merged.atomic) ||
    isCapabilitySupported(merged.atomicBatch)
  );
};

/**
 * useIsSmartAccount's rule: an EIP-7702 delegated EOA (0xef0100...) still pays
 * its own gas
 */
export const isContractCode = (code: Hex | undefined) =>
  !!code && code !== '0x' && !code.startsWith('0xef0100');
