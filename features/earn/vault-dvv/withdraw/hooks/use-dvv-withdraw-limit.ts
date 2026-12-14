import { useQuery } from '@tanstack/react-query';

import { publicQueryOptions, useMainnetOnlyWagmi } from 'modules/web3';

import { getDVVVaultContract } from '../../contracts';
import { DVV_QUERY_SCOPE } from '../../consts';

import type { PublicClient } from 'viem';

const publicDVVWithdrawLimitQuery = (publicClientMainnet: PublicClient) => ({
  queryKey: [DVV_QUERY_SCOPE, 'withdraw-limit'],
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
