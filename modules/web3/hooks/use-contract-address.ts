import type { Address } from 'viem';
import { useQuery } from '@tanstack/react-query';
import type {
  LIDO_CONTRACT_NAMES,
  LIDO_L2_CONTRACT_NAMES,
} from '@lidofinance/lido-ethereum-sdk/common';
import { LIDO_L2_CONTRACT_ADDRESSES } from '@lidofinance/lido-ethereum-sdk/common';

import { STRATEGY_IMMUTABLE } from 'modules/query';
import { web3Keys } from 'modules/web3/query-keys';

import { useLidoSDK } from '../web3-provider/lido-sdk';
import { useLidoSDKL2 } from '../web3-provider/lido-sdk-l2';

export const useContractAddress = (
  contractName: LIDO_CONTRACT_NAMES | LIDO_L2_CONTRACT_NAMES,
) => {
  const { core } = useLidoSDK();
  const { isL2 } = useLidoSDKL2();

  return useQuery<Address | null>({
    queryKey: web3Keys.contractAddress({
      chainId: core.chainId,
      isL2,
      contractName,
    }),
    enabled: !!core && !!core.chainId,
    ...STRATEGY_IMMUTABLE,
    queryFn: () => {
      if (isL2) {
        // LIDO_L2_CONTRACT_ADDRESSES[core.chainId] have only 'wsteth' and 'steth' contract names
        return (
          LIDO_L2_CONTRACT_ADDRESSES[core.chainId]?.[
            contractName as LIDO_L2_CONTRACT_NAMES
          ] ?? null
        );
      }

      return core.getContractAddress(contractName as LIDO_CONTRACT_NAMES);
    },
  });
};
