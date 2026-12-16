import { useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions } from 'modules/query';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';
import { useDebouncedValue } from 'shared/hooks/useDebouncedValue';
import { earnKeys } from 'features/earn/query-keys';

import { useDVVAvailable } from '../../hooks/use-dvv-available';
import { getDVVVaultContract } from '../../contracts';

export const useDVVPreviewWithdrawal = (amount?: bigint | null) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { isDappActive } = useDappStatus();
  const { isDVVAvailable } = useDVVAvailable();

  const isEnabled = isDappActive && isDVVAvailable && amount != null;

  const debouncedAmount = useDebouncedValue(amount, 500);
  const isDebounced = isEnabled && amount !== debouncedAmount;

  const query = useQuery({
    ...publicQueryOptions({
      queryKey: earnKeys.dvv.previewWithdraw({
        amount: isEnabled ? debouncedAmount?.toString() : null,
      }),
      queryFn: async () => {
        const vault = getDVVVaultContract(publicClientMainnet);

        if (!debouncedAmount) return { wsteth: 0n };

        const wstethAmount = await vault.read.previewRedeem([debouncedAmount]);

        return { wsteth: wstethAmount };
      },
    }),
    enabled: isEnabled,
  });

  const usdQuery = useWstethUsd(query.data?.wsteth);

  return {
    isLoading: isDebounced || query.isLoading || usdQuery.isLoading,
    data: {
      wsteth: query.data?.wsteth,
      usd: usdQuery.usdAmount,
      eth: usdQuery.ethAmount,
    },
  };
};
