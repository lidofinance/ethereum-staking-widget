import { useEthUsd } from 'shared/hooks/use-eth-usd';

import { useSTGTotals } from './use-stg-collect';

export const useSTGStats = () => {
  const { data: totals, isLoading: isTotalsLoading } = useSTGTotals();

  const { usdAmount: totalTvlUsd, isLoading: isEthUsdLoading } = useEthUsd(
    totals?.totalTvlWei,
  );

  return {
    isLoading: isTotalsLoading || isEthUsdLoading,
    totalTvlUsd,
  } as const;
};
