import { useCapabilities } from 'wagmi';

import {
  isAtomicBatchCapable,
  isCapabilitySupported,
  mergeCapabilities,
} from '../utils/capabilities';
import { useDappStatus } from './use-dapp-status';

export const useAA = () => {
  const { chainId, isAccountActive } = useDappStatus();
  const capabilitiesQuery = useCapabilities({
    query: {
      enabled: isAccountActive,
    },
  });

  const capabilities = mergeCapabilities(capabilitiesQuery.data, chainId);
  const isAtomicBatch = isAtomicBatchCapable(capabilities);

  const areAuxiliaryFundsSupported = isCapabilitySupported(
    capabilities?.auxiliaryFunds,
  );

  // per EIP-5792 ANY successful call to getCapabilities is a sign of EIP support
  // but MM is not following the spec properly
  const isAA = capabilitiesQuery.isFetched && isAtomicBatch;

  return {
    ...capabilitiesQuery,
    isAA,
    capabilities,
    isAtomicBatchSupported: isAtomicBatch,
    areAuxiliaryFundsSupported,
  };
};
