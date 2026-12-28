import { Suspense, useMemo, useState, type ReactNode } from 'react';
import { SegmentedControl, Skeleton } from '@lidofinance/lido-app-ui';

import {
  isLendRateKind,
  useLendHistory,
  type LendHistoryKind,
  type LendHistoryRange,
} from 'modules/lend';
import { lazyWithReload } from 'shared/missing-chunk';

import { LEND_DATA_UNAVAILABLE } from '../utils/format';
import {
  LEND_RANGE_LABELS,
  formatHistoryRate,
  formatHistoryRateAxis,
  formatHistoryUsd,
} from './utils/format';
import { buildLendHistorySeries } from './utils/series';

import styles from './history.module.css';

import type { LendMarketId } from '../routing/pages';

const HistoryChart = lazyWithReload(() => import('./history-chart'));

const PLOT_HEIGHT = 219;

export type HistoryKindOption = {
  kind: LendHistoryKind;
  // the tab that picks the series
  tab: string;
  // the heading over the value
  title: string;
};

type HistoryCardProps = {
  marketId: LendMarketId;
  kindOptions: HistoryKindOption[];
  ranges: LendHistoryRange[];
  defaultRange: LendHistoryRange;
  // the value in the heading; the last point of the series when it returns nothing
  renderCurrentValue?: (kind: LendHistoryKind) => ReactNode;
  testId: string;
};

/** a chart of one of the series over one of the ranges */
export const HistoryCard = ({
  marketId,
  kindOptions,
  ranges,
  defaultRange,
  renderCurrentValue,
  testId,
}: HistoryCardProps) => {
  const [kind, setKind] = useState(kindOptions[0].kind);
  const [range, setRange] = useState(defaultRange);
  const { data: history, isError } = useLendHistory(marketId, kind, range);

  const series = useMemo(
    () => history && buildLendHistorySeries({ range, ...history }),
    [history, range],
  );
  const isRate = isLendRateKind(kind);
  const lastPoint = series?.points[series.points.length - 1];
  const { title } = kindOptions.find((option) => option.kind === kind) ?? {};
  const plotSkeleton = <Skeleton variant="block" height={PLOT_HEIGHT} />;

  const formatValue = isRate ? formatHistoryRate : formatHistoryUsd;

  const getLastPointValue = () => {
    if (!series) return <Skeleton width={72} />;
    return lastPoint ? formatValue(lastPoint.value) : LEND_DATA_UNAVAILABLE;
  };

  const getPlot = () => {
    if (!series) {
      return isError ? (
        <p className={styles.status} role="alert">
          Couldn’t load chart data
        </p>
      ) : (
        plotSkeleton
      );
    }
    if (series.points.length === 0) {
      return <p className={styles.status}>No data yet</p>;
    }
    return (
      <Suspense fallback={plotSkeleton}>
        <HistoryChart
          series={series}
          formatValue={formatValue}
          formatAxisValue={isRate ? formatHistoryRateAxis : formatHistoryUsd}
        />
      </Suspense>
    );
  };

  return (
    <div className={styles.card} data-testid={testId}>
      <div className={styles.heading}>
        <span className={styles.title}>{title}</span>
        <span className={styles.value}>
          {renderCurrentValue?.(kind) ?? getLastPointValue()}
        </span>
      </div>
      <div className={styles.controls}>
        <SegmentedControl
          aria-label="Series"
          items={kindOptions.map((option) => ({
            value: option.kind,
            label: option.tab,
          }))}
          value={kind}
          onChange={(value) => setKind(value as LendHistoryKind)}
        />
        <SegmentedControl
          aria-label="Time range"
          items={ranges.map((value) => ({
            value,
            label: LEND_RANGE_LABELS[value],
          }))}
          value={range}
          onChange={(value) => setRange(value as LendHistoryRange)}
        />
      </div>
      <div className={styles.plot}>{getPlot()}</div>
    </div>
  );
};
