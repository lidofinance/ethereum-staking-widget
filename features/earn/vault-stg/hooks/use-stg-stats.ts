import { useEthUsd } from 'shared/hooks/use-eth-usd';
import { useSTGCollect } from './use-stg-collect';

export const useSTGStats = () => {
  const { data: collectorData, isLoading: isCollectorLoading } =
    useSTGCollect();

  const { usdAmount: totalTvlUsd, isLoading: isEthUsdLoading } = useEthUsd(
    collectorData?.totalTvlWei,
  );

  return {
    isLoading: isCollectorLoading || isEthUsdLoading,
    totalTvlUsd,
  } as const;
};
