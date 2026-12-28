import { getShortenedNumber } from 'shared/formatters/utils';

import { formatPlainPercent } from '../../utils/format';

import type {
  LendHistoryKind,
  LendHistoryRange,
  LendMarketSnapshot,
} from 'modules/lend';

export const LEND_RANGE_LABELS: Record<LendHistoryRange, string> = {
  '1d': '1D',
  '1w': '1W',
  '1m': '1M',
  '1y': '1Y',
  all: 'All',
};

const SHORTENED_USD_MIN = 1000;

/** a chart value in USD: shortened from a thousand, with cents below */
export const formatHistoryUsd = (usd: number) =>
  usd >= SHORTENED_USD_MIN
    ? `$${getShortenedNumber(usd, '0')}`
    : `$${Number(usd.toFixed(2))}`;

export const formatHistoryRate = (percent: number) =>
  formatPlainPercent(percent);

/** a y-axis label of a rate: whole percents when the step is a whole percent */
export const formatHistoryRateAxis = (percent: number, axisStep: number) =>
  `${percent.toFixed(axisStep >= 1 ? 0 : 2)}%`;

/** the amount the market holds now, by the series that tracks it */
export const getMarketAmount = (
  kind: LendHistoryKind,
  snapshot: LendMarketSnapshot,
) => {
  if (kind === 'total-supply') return snapshot.totalSupplyAssets;
  if (kind === 'total-borrow') return snapshot.totalBorrowAssets;
  return snapshot.availableLiquidity;
};
