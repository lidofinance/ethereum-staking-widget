import { useEthUsd } from 'shared/hooks/use-eth-usd';
import { unixTimestampToMs } from 'utils/unix-timestamp-to-ms';

import { ETH_VAULT_BASE_ASSET_DECIMALS } from '../consts';
import { useEthVaultTotals } from './use-vault-totals';

export const useEthVaultStats = () => {
  const { data: totals, isLoading: isTotalsLoading } = useEthVaultTotals();
  const totalTvlWei = totals?.totalTvlWei;
  const collectorTimestamp = totals?.collectorTimestamp; // unix timestamp in seconds

  const { usdAmount, isLoading: isEthUsdLoading } = useEthUsd(totalTvlWei);
  const tvlUpdateTimestampMs =
    collectorTimestamp != null
      ? unixTimestampToMs(collectorTimestamp)
      : undefined;

  return {
    isLoading: isTotalsLoading || isEthUsdLoading,
    tvlUsd: usdAmount,
    tvlBaseAsset: totalTvlWei, // uses base asset – ETH
    tvlBaseAssetDecimals: ETH_VAULT_BASE_ASSET_DECIMALS,
    tvlUpdateTimestampMs,
  } as const;
};
