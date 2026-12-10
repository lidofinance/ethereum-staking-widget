import type { ReactNode } from 'react';

// a segment of the allocation line chart
type LineData = {
  color?: string;
  labelPosition?: 'top' | 'bottom';
  threshold: {
    value: number;
    color?: string;
    label: string;
    description: string;
    descriptionElement?: ReactNode;
  };
};

export type LineDataWithAllocation = LineData & { allocation: number };
export type AllocationItem = {
  allocation: number;
  chain: string;
  protocol: string;
  tvlETH: bigint;
  tvlUSD: number;
  icon?: React.FunctionComponent;
};

export type VaultAllocationProps = {
  data?: {
    lastUpdated: number;
    chartData: LineDataWithAllocation[];
    positions: AllocationItem[];
    totalTvlUsd?: number;
    totalTvlWei?: bigint;
  };
  isLoading: boolean;
  apy?: number;
  footer?: string;
};
