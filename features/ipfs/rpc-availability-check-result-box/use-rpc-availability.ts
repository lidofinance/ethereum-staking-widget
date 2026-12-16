import { LIDO_CONTRACT_NAMES } from '@lidofinance/lido-ethereum-sdk/common';
import { useQuery } from '@tanstack/react-query';

import { config } from 'config';
import { useGetRpcUrlByChainId } from 'config/rpc';
import { STRATEGY_LAZY } from 'modules/query';
import { useDappStatus, useContractAddress } from 'modules/web3';
import { checkRpcUrl } from 'utils/check-rpc-url';
import { ipfsKeys } from 'features/ipfs/query-keys';

import type { CHAIN_ID } from 'consts/chains';

/** whether the RPC of the dapp chain answers; checked in the IPFS build only */
export const useRpcAvailability = () => {
  const { chainId } = useDappStatus();
  const { data: stethAddress } = useContractAddress(LIDO_CONTRACT_NAMES.lido);
  const rpcUrl = useGetRpcUrlByChainId()(chainId as CHAIN_ID);
  const { data, isLoading } = useQuery({
    queryKey: ipfsKeys.rpcAvailability({ chainId, rpcUrl, stethAddress }),
    ...STRATEGY_LAZY,
    enabled: !!config.ipfsMode,
    queryFn: () => checkRpcUrl(rpcUrl, chainId, stethAddress),
  });
  return { isRPCAvailable: data === true, isLoading };
};
