import { AllocationItem as AllocationPosition } from 'features/earn/shared/vault-allocation/types';
import { randomColor } from 'features/earn/shared/vault-allocation/utils';
import {
  AVAILABLE_COLOR,
  AVAILABLE_TIP,
  OTHER_TIP,
  OTHERS_COLOR,
  PENDING_TIP,
} from 'features/earn/shared/metavault-allocation/consts';
import type {
  AllocationGroup,
  AllocationTableData,
} from 'features/earn/shared/metavault-allocation';

import {
  ALLOCATION_PROTOCOL_IDS_KNOWN,
  ALLOCATION_ICONS_BY_ID,
  ALLOCATION_PENDING_ID,
  ALLOCATION_TOKEN_IDS_AVAILABLE,
  ALLOCATION_ITEM_DEFAULT,
  AllocationProtocolId,
} from './consts';

type FetchedPosition = {
  id: AllocationProtocolId | string;
  label: string;
  chain: string;
  sharePercent: number;
  tvl: { amount: string };
};

const calculateTvlUSD = (totalTvlUsd: number, sharePercent: number): number => {
  return (totalTvlUsd / 100) * sharePercent;
};

const createAllocationPosition = (
  position: FetchedPosition,
  totalTvlUsd: number,
): AllocationPosition => ({
  allocation: position.sharePercent,
  chain: position.chain,
  protocol: position.label,
  tvlETH: BigInt(position.tvl.amount),
  tvlUSD: calculateTvlUSD(totalTvlUsd, position.sharePercent),
  icon: ALLOCATION_ICONS_BY_ID[position.id as AllocationProtocolId],
});

type PositionCategory = 'known' | 'pending' | 'available' | 'other';

type CategorizedPosition = {
  item: AllocationPosition;
  category: PositionCategory;
};

const categorizePosition = (
  position: FetchedPosition,
  totalTvlUsd: number,
): CategorizedPosition => {
  const item = createAllocationPosition(position, totalTvlUsd);
  let category: PositionCategory = 'other';

  if (
    ALLOCATION_PROTOCOL_IDS_KNOWN.includes(position.id as AllocationProtocolId)
  ) {
    category = 'known';
  }

  if (position.id === ALLOCATION_PENDING_ID) {
    category = 'pending';
  }

  if (ALLOCATION_TOKEN_IDS_AVAILABLE.includes(position.id)) {
    category = 'available';
  }

  // avoid categorizing positions with zero allocation
  if (position.sharePercent <= 0 || item.tvlUSD <= 0) {
    category = 'other';
  }

  return {
    category,
    item,
  };
};

export const categorizePositions = (
  fetchedPositions: FetchedPosition[],
  totalTvlUsd: number,
) => {
  const known: AllocationPosition[] = [];
  let available: AllocationPosition = {
    ...ALLOCATION_ITEM_DEFAULT,
    protocol: 'Available',
  };
  let pending: AllocationPosition = { ...ALLOCATION_ITEM_DEFAULT };
  let other: AllocationPosition = { ...ALLOCATION_ITEM_DEFAULT };

  fetchedPositions.forEach((allocation) => {
    const categorizedAllocation = categorizePosition(allocation, totalTvlUsd);

    switch (categorizedAllocation.category) {
      case 'known':
        known.push(categorizedAllocation.item);
        break;
      case 'pending':
        pending = categorizedAllocation.item;
        break;
      case 'available':
        available = {
          ...available,
          allocation:
            available.allocation + categorizedAllocation.item.allocation,
          tvlETH: available.tvlETH + categorizedAllocation.item.tvlETH,
          tvlUSD: available.tvlUSD + categorizedAllocation.item.tvlUSD,
        };
        break;
      case 'other':
        other = {
          ...other,
          allocation: other.allocation + categorizedAllocation.item.allocation,
          tvlETH: other.tvlETH + categorizedAllocation.item.tvlETH,
          tvlUSD: other.tvlUSD + categorizedAllocation.item.tvlUSD,
        };
        break;
    }
  });

  return { known, available, pending, other };
};

// Converts the positions to the format of the shared allocation card.
// Known protocols form one group; the rest are summary rows.
export const toAllocationTableData = (
  categorized: ReturnType<typeof categorizePositions>,
): Pick<AllocationTableData, 'chartData' | 'groups' | 'flatItems'> => {
  const { available, pending, other } = categorized;
  const known = [...categorized.known].sort(
    (a, b) => b.allocation - a.allocation,
  );

  const summaries = [
    known.length > 0 && {
      position: available,
      color: AVAILABLE_COLOR,
      info: AVAILABLE_TIP,
    },
    pending.allocation > 0 && {
      position: pending,
      color: randomColor(known.length),
      info: PENDING_TIP,
    },
    other.allocation > 0 && {
      position: other,
      color: OTHERS_COLOR,
      info: OTHER_TIP,
    },
  ].filter((summary) => !!summary);

  const groups: AllocationGroup[] =
    known.length > 0
      ? [
          {
            name: 'Strategies',
            allocation: known.reduce((sum, item) => sum + item.allocation, 0),
            tvlUSD: known.reduce((sum, item) => sum + item.tvlUSD, 0),
            items: known.map((item) => ({
              id: `${item.protocol}-${item.chain}`,
              label: item.protocol,
              chain: item.chain,
              allocation: item.allocation,
              tvlUSD: item.tvlUSD,
              tvlETH: item.tvlETH,
              icon: item.icon,
            })),
          },
        ]
      : [];

  return {
    chartData: [
      ...known.map((item, index) => ({
        name: item.protocol,
        color: randomColor(index),
        allocation: item.allocation,
      })),
      ...summaries.map(({ position, color }) => ({
        name: position.protocol,
        color,
        allocation: position.allocation,
        isSummary: true,
      })),
    ],
    groups,
    flatItems: summaries.map(({ position, info }) => ({
      name: position.protocol,
      isSummary: true,
      info,
      allocation: position.allocation,
      tvlUSD: position.tvlUSD,
    })),
  };
};
