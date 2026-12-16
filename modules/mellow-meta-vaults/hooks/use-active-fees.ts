import { useQuery } from '@tanstack/react-query';
import { getContract } from 'viem';
import invariant from 'tiny-invariant';

import { STRATEGY_CONSTANT } from 'modules/query';
import { useMainnetOnlyWagmi } from 'modules/web3';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';

import { FEE_MANAGER_ABI } from '../abi';
import { formatActiveFees } from '../utils/format-fee-d6';

import type { VaultContract } from '../types/contracts';

type UseActiveFeesArgs = {
  vault: VaultContract;
};

export const useActiveFees = ({ vault }: UseActiveFeesArgs) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const query = useQuery({
    queryKey: mellowMetaVaultsKeys.activeFees({ vault: vault.address }),
    ...STRATEGY_CONSTANT,
    queryFn: async () => {
      invariant(publicClientMainnet, 'Public client is not available');

      // Resolved on-chain rather than from config
      const feeManagerAddress = await vault.read.feeManager();

      const feeManager = getContract({
        abi: FEE_MANAGER_ABI,
        address: feeManagerAddress,
        client: { public: publicClientMainnet },
      });

      const [protocolFeeD6, performanceFeeD6] = await Promise.all([
        feeManager.read.protocolFeeD6(),
        feeManager.read.performanceFeeD6(),
      ]);

      return { protocolFeeD6, performanceFeeD6 };
    },
    select: formatActiveFees,
  });

  return {
    isLoading: query.isLoading,
    value: query.data,
  };
};
