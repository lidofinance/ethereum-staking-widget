import { useQuery } from '@tanstack/react-query';

import {
  publicQueryOptions,
  useDappStatus,
  useMainnetOnlyWagmi,
} from 'modules/web3';
import { useDebouncedValue } from 'shared/hooks/useDebouncedValue';
import { useWstethUsd } from 'shared/hooks/use-wsteth-usd';

import { STG_QUERY_SCOPE } from '../../consts';
import { getWithdrawalParams } from '../utils';

type UseSTGPreviewWithdrawArgs = {
  shares?: bigint | null;
};

export const useSTGPreviewWithdraw = ({
  shares: strethShares,
}: UseSTGPreviewWithdrawArgs) => {
  const { isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const isEnabled = isDappActive && strethShares != null;

  const debouncedStrethShares = useDebouncedValue(strethShares, 500);
  const isDebounced = isEnabled && strethShares !== debouncedStrethShares;

  const query = useQuery({
    ...publicQueryOptions({
      queryKey: [
        STG_QUERY_SCOPE,
        'preview-withdraw',
        { amount: isEnabled ? debouncedStrethShares?.toString() : null },
      ],
      queryFn: async () => {
        if (!debouncedStrethShares) return { wsteth: 0n };

        const { assets: wsteth } = await getWithdrawalParams({
          shares: debouncedStrethShares,
          publicClient: publicClientMainnet,
        });

        return { wsteth };
      },
    }),
    enabled: isEnabled,
  });

  const wstethUsdQuery = useWstethUsd(query.data?.wsteth ?? 0n);

  return {
    isLoading: isDebounced || query.isLoading || wstethUsdQuery.isLoading,
    data: {
      wsteth: query.data?.wsteth,
      usd: wstethUsdQuery.usdAmount,
    },
  };
};
