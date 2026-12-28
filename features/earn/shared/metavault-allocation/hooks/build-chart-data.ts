import { getOwnProperty } from 'utils/get-own-property';

import type { AllocationChartItem } from '../types';
import {
  AVAILABLE_COLOR,
  NETWORK_LABELS,
  OTHERS_COLOR,
  PENDING_COLOR,
  PROTOCOL_LABELS,
  UNATTRIBUTED_LABEL,
  getChartColor,
} from '../consts';

// A position with its share of the whole vault, not of its subvault.
export type ChartPosition = {
  protocol?: string;
  chain?: string;
  allocation: number;
};

export type ChartSummaryKey = 'available' | 'pending' | 'others';

export type ChartSummary = {
  key: ChartSummaryKey;
  label: string;
  allocation: number;
  // Share per chain. Others has no chain, so the network view adds it to Unattributed.
  byChain?: ReadonlyMap<string, number>;
};

const SUMMARY_COLORS: Record<ChartSummaryKey, string> = {
  available: AVAILABLE_COLOR,
  pending: PENDING_COLOR,
  others: OTHERS_COLOR,
};

export const getSummaryColor = (key: ChartSummaryKey): string =>
  SUMMARY_COLORS[key];

// The API sends earnUSD as a generic Mellow vault. The icon lookup uses the same rule.
export const getAllocationProtocolKey = (
  protocol?: string,
  id?: string,
): string | undefined => {
  const key = protocol?.trim().toLowerCase();
  if (!key) return undefined;

  if (key === 'mellow-core-vault' && id?.trim().toLowerCase() === 'earnusd') {
    return 'mellow-earnusd';
  }

  return key;
};

const toTitle = (key: string): string => {
  const words = key.replace(/[-_]+/gu, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const getProtocolLabel = (key: string): string =>
  getOwnProperty(PROTOCOL_LABELS, key) ?? toTitle(key);

export const getNetworkLabel = (key: string): string =>
  getOwnProperty(NETWORK_LABELS, key) ?? toTitle(key);

const SHARE_EPSILON = 1e-9;

type Bucket = { key: string; allocation: number };

const addToBucket = (
  buckets: Map<string, number>,
  key: string,
  allocation: number,
): void => {
  if (allocation <= 0) return;
  buckets.set(key, (buckets.get(key) ?? 0) + allocation);
};

const toSortedBuckets = (buckets: Map<string, number>): Bucket[] =>
  [...buckets.entries()]
    .map(([key, allocation]) => ({ key, allocation }))
    .sort((left, right) => right.allocation - left.allocation);

const toChartItems = (
  buckets: Bucket[],
  getLabel: (key: string) => string,
): AllocationChartItem[] =>
  buckets.map(({ key, allocation }, index) => ({
    name: getLabel(key),
    allocation,
    color: getChartColor(index),
  }));

const toSummaryItem = (
  key: ChartSummaryKey,
  name: string,
  allocation: number,
): AllocationChartItem => ({
  name,
  allocation,
  isSummary: true,
  color: getSummaryColor(key),
});

const findSummary = (
  summaries: readonly ChartSummary[],
  key: ChartSummaryKey,
): ChartSummary | undefined => summaries.find((summary) => summary.key === key);

export const buildProtocolChartData = (
  positions: readonly ChartPosition[],
  summaries: readonly ChartSummary[],
): AllocationChartItem[] => {
  const buckets = new Map<string, number>();
  let unattributed = 0;

  for (const position of positions) {
    if (position.protocol) {
      addToBucket(buckets, position.protocol, position.allocation);
    } else {
      unattributed += position.allocation;
    }
  }

  const items = toChartItems(toSortedBuckets(buckets), getProtocolLabel);

  for (const key of ['available', 'pending'] as const) {
    const summary = findSummary(summaries, key);
    if (summary && summary.allocation > 0) {
      items.push(toSummaryItem(key, summary.label, summary.allocation));
    }
  }

  unattributed += findSummary(summaries, 'others')?.allocation ?? 0;
  if (unattributed > 0) {
    items.push(toSummaryItem('others', UNATTRIBUTED_LABEL, unattributed));
  }

  return items;
};

export const buildNetworkChartData = (
  positions: readonly ChartPosition[],
  summaries: readonly ChartSummary[],
): AllocationChartItem[] => {
  const buckets = new Map<string, number>();
  let unattributed = 0;

  for (const position of positions) {
    if (position.chain) {
      addToBucket(buckets, position.chain, position.allocation);
    } else {
      unattributed += position.allocation;
    }
  }

  for (const summary of summaries) {
    if (summary.allocation <= 0) continue;

    if (!summary.byChain) {
      unattributed += summary.allocation;
      continue;
    }

    let attributed = 0;
    for (const [chain, allocation] of summary.byChain) {
      addToBucket(buckets, chain, allocation);
      attributed += allocation;
    }
    // Keep the bar total equal to the summary total if a chain is missing.
    // Ignore the float error of the sum.
    const rest = summary.allocation - attributed;
    if (rest > SHARE_EPSILON) unattributed += rest;
  }

  const items = toChartItems(toSortedBuckets(buckets), getNetworkLabel);

  if (unattributed > 0) {
    items.push(toSummaryItem('others', UNATTRIBUTED_LABEL, unattributed));
  }

  return items;
};
