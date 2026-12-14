import { convertTotalUsdToNumber } from 'features/earn/shared/utils/collector-totalusd';
import { unixTimestampToMs } from 'utils/unix-timestamp-to-ms';

import { USD_VAULT_BASE_ASSET_DECIMALS } from '../consts';
import { useUsdVaultTotals } from './use-vault-totals';

export const useUsdVaultStats = () => {
  const { data: totals, isLoading: isTotalsLoading } = useUsdVaultTotals();
  const totalTvlWei = totals?.totalTvlWei;
  const collectorTimestamp = totals?.collectorTimestamp; // unix timestamp in seconds

  const tvlUsd = convertTotalUsdToNumber(totals?.totalTvlUsd);
  const tvlUpdateTimestampMs =
    collectorTimestamp != null
      ? unixTimestampToMs(collectorTimestamp)
      : undefined;

  return {
    isLoading: isTotalsLoading,
    tvlUsd,
    tvlBaseAsset: totalTvlWei, // uses base asset – USDC
    tvlBaseAssetDecimals: USD_VAULT_BASE_ASSET_DECIMALS,
    tvlUpdateTimestampMs,
  } as const;
};
