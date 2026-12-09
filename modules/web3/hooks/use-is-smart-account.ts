import { useBytecode } from 'wagmi';

import { isContractCode } from '../utils/capabilities';
import { useDappStatus } from './use-dapp-status';
import { useAA } from './use-aa';

import type { Address } from 'viem';

export const useIsSmartAccount = () => {
  const { address, chainId } = useDappStatus();
  const {
    isAA,
    capabilities,
    isLoading: isAALoading,
    error: isAAError,
  } = useAA();

  const shouldLegacyFetch = !!address && !isAA;

  // pre-eip5792
  const {
    data: hasBytecode,
    isLoading: isContractLoading,
    error: isContractError,
  } = useBytecode({
    address: address as Address,
    chainId,
    query: {
      enabled: shouldLegacyFetch,
      select: isContractCode,
    },
  });

  return {
    isAA,
    hasBytecode,
    isSmartAccount: isAA || hasBytecode,
    capabilities,
    // prevents legacy logic from polluting state
    isLoading: isContractLoading || (shouldLegacyFetch && isAALoading),
    error: isAAError || (shouldLegacyFetch ? isContractError : undefined),
  };
};
