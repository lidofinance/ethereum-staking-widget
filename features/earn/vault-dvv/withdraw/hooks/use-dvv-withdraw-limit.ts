import { useQuery } from '@tanstack/react-query';

import { useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import { getDVVVaultContract } from '../../contracts';

import type { PublicClient } from 'viem';

const publicDVVWithdrawLimitQuery = (publicClientMainnet: PublicClient) => ({
  queryKey: earnKeys.dvv.withdrawLimit(),
  queryFn: async () => {
    const vault = getDVVVaultContract(publicClientMainnet);
    const isWithdrawalPaused = await vault.read.withdrawalPause();

    return { isWithdrawalPaused };
  },
});

export const useDVVWithdrawLimit = () => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  return useQuery(
    publicQueryOptions(publicDVVWithdrawLimitQuery(publicClientMainnet)),
  );
};
