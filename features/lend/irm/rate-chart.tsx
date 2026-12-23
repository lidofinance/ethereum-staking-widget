import { useEffect, useState } from 'react';
import { Tag, useThemeToggle } from '@lidofinance/lido-app-ui';
import { use as registerCharts } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

import { formatPercent } from 'shared/formatters';
import { useEChartsInstance } from 'shared/hooks/use-echarts-instance';

import styles from './rate-model.module.css';

import type { LendRateModelSnapshot } from 'modules/lend';

registerCharts([LineChart, GridComponent, SVGRenderer]);

// the plot area inside the canvas; the overlay in the CSS uses the same insets
const GRID = { top: 34, right: 56, bottom: 34, left: 0 };
const PLOT_HEIGHT = 180;
const AXIS_STEPS = 3;
const TAG_HEIGHT = 24;

// a "nice" axis step: 1, 2 or 5 times a power of ten
const getAxisStep = (maxValue: number) => {
  if (!maxValue) return 1;
  const rawStep = maxValue / AXIS_STEPS;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const niceStep =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return niceStep * magnitude;
};

type RateChartProps = {
  rateModel: LendRateModelSnapshot;
  currentLabel: string;
  targetLabel: string;
  capLabel: string;
};

/** supply and borrow APY over utilization, with the current point, the target and the cap */
export default function RateChart({
  rateModel,
  currentLabel,
  targetLabel,
  capLabel,
}: RateChartProps) {
  const { chartRef, chartInstanceRef } = useEChartsInstance();
  const { themeName } = useThemeToggle();
  const [plotWidth, setPlotWidth] = useState(0);
  const { points, current, target, capApy } = rateModel;

  const axisStep = getAxisStep(
    points.reduce(
      (maxApy, point) => Math.max(maxApy, point.borrowApy, point.supplyApy),
      capApy ?? 0,
    ),
  );
  const axisMax = AXIS_STEPS * axisStep;

  useEffect(() => {
    const chartContainer = chartRef.current;
    const chart = chartInstanceRef.current;
    if (!chartContainer || !chart) return;

    const containerStyle = getComputedStyle(chartContainer);
    const getColor = (token: string) =>
      containerStyle.getPropertyValue(`--lido-app-ui-color-${token}`).trim();
    const fractionDigits =
      axisStep >= 1 ? 0 : Math.min(2, Math.ceil(-Math.log10(axisStep)));

    chart.setOption({
      animation: false,
      grid: GRID,
      xAxis: { type: 'value', min: 0, max: 100, show: false },
      yAxis: {
        type: 'value',
        position: 'right',
        axisLine: { show: false },
        axisTick: { show: false },
        min: 0,
        max: axisMax,
        interval: axisStep,
        axisLabel: {
          margin: 16,
          color: getColor('text-tertiary'),
          fontFamily: containerStyle.fontFamily,
          fontSize: 12,
          formatter: (apy: number) =>
            apy === 0 ? '0' : formatPercent(apy, 'percent', fractionDigits),
        },
        splitLine: {
          lineStyle: {
            // the light theme has no token this faint
            color:
              themeName === 'dark' ? getColor('border-default') : '#e7e7e7',
          },
        },
      },
      series: (['supplyApy', 'borrowApy'] as const).map((rate) => ({
        type: 'line',
        silent: true,
        showSymbol: false,
        lineStyle: {
          width: 2,
          color: getColor(
            rate === 'borrowApy' ? 'text-active' : 'text-tertiary',
          ),
          cap: 'round',
          join: 'round',
        },
        data: points.map((point) => [point.utilizationPercent, point[rate]]),
      })),
    });
  }, [chartRef, chartInstanceRef, points, themeName, axisStep, axisMax]);

  // the labels are placed in pixels, so they follow the width
  useEffect(() => {
    const chartContainer = chartRef.current;
    if (!chartContainer) return;
    const resizeObserver = new ResizeObserver(() =>
      setPlotWidth(chartContainer.clientWidth - GRID.right),
    );
    resizeObserver.observe(chartContainer);
    return () => resizeObserver.disconnect();
  }, [chartRef]);

  const capTop = GRID.top + PLOT_HEIGHT * (1 - (capApy ?? 0) / axisMax);
  // the "Current" tag hangs to the left of its marker past the middle
  const currentTagLeft =
    (plotWidth * current.utilizationPercent) / 100 -
    (current.utilizationPercent > 50 ? 120 : 0);
  const isCapTagOverCurrentTag =
    capTop - TAG_HEIGHT / 2 < 32 &&
    capTop + TAG_HEIGHT / 2 > 8 &&
    currentTagLeft < 96;

  return (
    <div className={styles.plot} data-testid="lend-rate-chart">
      <div className={styles.chartCanvas} ref={chartRef} aria-hidden="true" />
      <div className={styles.layer}>
        {capApy !== undefined && (
          <>
            <div className={styles.cap} style={{ top: capTop }} />
            <Tag
              className={styles.chartTag}
              variant="info"
              style={{
                top: isCapTagOverCurrentTag
                  ? capTop + 4
                  : capTop - TAG_HEIGHT / 2,
              }}
            >
              Cap ({capLabel})
            </Tag>
          </>
        )}
        <span className={styles.axisLabel}>0</span>
        <span
          className={styles.axisLabel}
          data-axis="target"
          style={{ left: `${target.utilizationPercent}%` }}
        >
          {targetLabel}
        </span>
        {(['current', 'target'] as const).map((point) => {
          const { utilizationPercent } = rateModel[point];
          const isCurrent = point === 'current';
          return (
            <div
              key={point}
              className={styles.marker}
              data-point={point}
              style={{ left: `${utilizationPercent}%` }}
            >
              <Tag
                className={styles.chartTag}
                variant={isCurrent ? 'success' : 'default'}
                style={{
                  top: isCurrent ? 8 : 40,
                  transform:
                    utilizationPercent > 50 ? 'translateX(-100%)' : undefined,
                }}
              >
                {isCurrent
                  ? `Current (${currentLabel})`
                  : `Target (${targetLabel})`}
              </Tag>
            </div>
          );
        })}
      </div>
    </div>
  );
}
