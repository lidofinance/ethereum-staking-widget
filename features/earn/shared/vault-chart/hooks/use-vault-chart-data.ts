import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { formatUnits } from 'viem';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { publicQueryOptions } from 'modules/web3';
import { useEthUsd } from 'shared/hooks/use-eth-usd';
import { unixTimestampToMs } from 'utils/unix-timestamp-to-ms';
import { useEthVaultStats } from 'features/earn/vault-eth/hooks/use-vault-stats';
import { useUsdVaultStats } from 'features/earn/vault-usd/hooks/use-vault-stats';

import { fetchMetavaultChartData } from '../apy-data/metavault-apy';
import { METAVAULT_QUERY_SCOPE } from '../consts';
import { isChartTimestampMs } from '../utils';

import type { Address } from 'viem';

export type NormalizedVaultChartPoint = {
  timestampMs: number;
  /** TVL: ETH for ETH vaults, USD for USD vaults. */
  tvl: number;
  /** TVL in USD, only populated for ETH vaults (for the tooltip). */
  tvlUsd?: number;
  /** APY as a plain percentage (e.g. 5.25 for 5.25%). */
  apyValue: number;
};

type UseMetavaultChartDataProps = {
  fromTimestamp: number;
  vaultAddress?: Address;
  isETHVault: boolean;
};

export const useMetavaultChartData = ({
  fromTimestamp,
  vaultAddress,
  isETHVault,
}: UseMetavaultChartDataProps) => {
  const {
    data: rawData,
    isLoading: isVaultLoading,
    isError,
    isPlaceholderData,
  } = useQuery({
    ...publicQueryOptions({
      queryKey: [
        METAVAULT_QUERY_SCOPE,
        'chart-data',
        vaultAddress,
        fromTimestamp,
      ],
      queryFn: async () => {
        if (!vaultAddress) return null;

        return fetchMetavaultChartData(vaultAddress, fromTimestamp);
      },
      strategy: STRATEGY_CONSTANT,
    }),
    // Keep the old range on screen while a longer range loads
    placeholderData: keepPreviousData,
    enabled: !!vaultAddress,
  });

  // ETH price is used to show a USD equivalent in the TVL tooltip for ETH vaults.
  // Globally cached — no extra network requests.
  const { price: ethPrice } = useEthUsd();

  const {
    tvlUsd: ethVaultTvlUsd,
    tvlBaseAsset: ethVaultBaseAsset,
    tvlBaseAssetDecimals: ethVaultBaseAssetDecimals,
    tvlUpdateTimestampMs: ethVaultUpdateTimestampMs,
  } = useEthVaultStats();

  const {
    tvlUsd: usdVaultTvlUsd,
    tvlUpdateTimestampMs: usdVaultUpdateTimestampMs,
  } = useUsdVaultStats();

  const currentTvlPoint = useMemo(() => {
    if (isETHVault) {
      if (
        ethVaultBaseAsset == null ||
        ethVaultTvlUsd == null ||
        ethVaultUpdateTimestampMs == null
      )
        return null;

      return {
        timestampMs: ethVaultUpdateTimestampMs,
        tvl: Number(formatUnits(ethVaultBaseAsset, ethVaultBaseAssetDecimals)),
        tvlUsd: ethVaultTvlUsd,
      };
    }

    if (usdVaultTvlUsd == null || usdVaultUpdateTimestampMs == null)
      return null;

    return {
      timestampMs: usdVaultUpdateTimestampMs,
      // USD Vault uses USDC as a base asset, so we can use TVL in USD directly.
      tvl: usdVaultTvlUsd,
      tvlUsd: undefined, // Not needed for USD vault.
    };
  }, [
    isETHVault,
    usdVaultUpdateTimestampMs,
    usdVaultTvlUsd,
    ethVaultBaseAsset,
    ethVaultTvlUsd,
    ethVaultUpdateTimestampMs,
    ethVaultBaseAssetDecimals,
  ]);

  const data = useMemo((): NormalizedVaultChartPoint[] | null => {
    if (!rawData) return null;

    const points = rawData.flatMap((item) => {
      const timestampMs = unixTimestampToMs(Number(item.timestamp));
      // drop points that cannot be placed on the time axis
      if (!isChartTimestampMs(timestampMs)) return [];

      const tvl = Number(
        formatUnits(BigInt(item.tvl.amount), item.tvl.decimals),
      );
      const tvlUsd =
        isETHVault && ethPrice
          ? Number(
              formatUnits(
                BigInt(item.tvl.amount) * ethPrice.latestAnswer,
                Number(18n + ethPrice.decimals),
              ),
            )
          : undefined;

      return [
        {
          timestampMs,
          tvl,
          tvlUsd,
          apyValue: Number(Number(item.apy.value).toFixed(2)),
        },
      ];
    });

    const droppedCount = rawData.length - points.length;
    if (droppedCount > 0) {
      console.warn(
        `[useMetavaultChartData] dropped ${droppedCount} point(s) with an invalid timestamp`,
      );
    }
    return points;
  }, [rawData, isETHVault, ethPrice]);

  return {
    data,
    currentTvlPoint,
    isLoading: isVaultLoading,
    isPlaceholderData,
    isError,
  };
};
