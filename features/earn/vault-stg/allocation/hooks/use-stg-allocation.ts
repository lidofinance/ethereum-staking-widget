import { useMemo } from 'react';

import type { AllocationTableData } from 'features/earn/shared/metavault-allocation';

import { useSTGStats } from '../../hooks/use-stg-stats';
import { categorizePositions, toAllocationTableData } from '../utils';

const EMPTY_DATA: AllocationTableData = {
  lastUpdated: 0,
  chartData: [],
  groups: [],
};

export const useSTGAllocation = () => {
  const {
    fetchedPositions,
    lastUpdateTimestamp,
    totalTvlUsd,
    totalTvlWei,
    isLoading,
  } = useSTGStats();

  const data = useMemo((): AllocationTableData => {
    if (!fetchedPositions?.length || !totalTvlUsd) return EMPTY_DATA;

    const categorized = categorizePositions(fetchedPositions, totalTvlUsd);

    return {
      ...toAllocationTableData(categorized),
      totalTvlUsd,
      totalTvlWei,
      lastUpdated: lastUpdateTimestamp ?? 0,
    };
  }, [fetchedPositions, totalTvlUsd, totalTvlWei, lastUpdateTimestamp]);

  return { data, isLoading };
};
