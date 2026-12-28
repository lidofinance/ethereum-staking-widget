import { useEffect } from 'react';
import { useThemeToggle } from '@lidofinance/lido-app-ui';
import { color as chartColor, use as registerCharts } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

import { DAY_SECONDS } from 'modules/lend';
import { useEChartsInstance } from 'shared/hooks/use-echarts-instance';

import { getAxisStep } from '../utils/axis-step';
import {
  formatHistoryAxisTime,
  formatHistoryPointTime,
  isUtcStep,
} from './utils/labels';

import styles from './history.module.css';

import type { LendHistorySeries } from './utils/series';

registerCharts([LineChart, GridComponent, TooltipComponent, SVGRenderer]);

const MS_PER_SECOND = 1000;
const GRID = { top: 10, right: 56, bottom: 28, left: 0 };
const AXIS_STEPS = 3;
const AREA_OPACITY = 0.24;

type HistoryChartProps = {
  series: LendHistorySeries;
  formatValue: (value: number) => string;
  // the y-axis labels follow the size of the axis step
  formatAxisValue: (value: number, axisStep: number) => string;
};

/** a series over time as a line with a faded area under it */
export default function HistoryChart({
  series,
  formatValue,
  formatAxisValue,
}: HistoryChartProps) {
  const { chartRef, chartInstanceRef } = useEChartsInstance();
  const { themeName } = useThemeToggle();

  useEffect(() => {
    const chartContainer = chartRef.current;
    const chart = chartInstanceRef.current;
    if (!chartContainer || !chart) return;

    const { points, stepSeconds, spanSeconds } = series;
    const containerStyle = getComputedStyle(chartContainer);
    const getColor = (token: string) =>
      containerStyle.getPropertyValue(`--lido-app-ui-color-${token}`).trim();
    const lineColor = getColor('chart-01');
    const labelStyle = {
      color: getColor('text-tertiary'),
      fontFamily: containerStyle.fontFamily,
      fontSize: 12,
    };
    const axisStep = getAxisStep(
      points.reduce((maxValue, { value }) => Math.max(maxValue, value), 0),
      AXIS_STEPS,
    );

    chart.setOption(
      {
        animation: false,
        useUTC: isUtcStep(stepSeconds),
        grid: GRID,
        tooltip: {
          trigger: 'axis',
          confine: true,
          padding: [6, 12],
          borderColor: getColor('border-default'),
          backgroundColor: getColor('background-page'),
          textStyle: {
            color: getColor('text-default'),
            fontFamily: containerStyle.fontFamily,
            fontSize: 12,
          },
          axisPointer: {
            type: 'line',
            lineStyle: { color: lineColor, type: [4, 4] },
          },
          formatter: (hovered: { value: [number, number] }[]) => {
            const [timeMs, value] = hovered[0].value;
            const time = formatHistoryPointTime(
              timeMs / MS_PER_SECOND,
              stepSeconds,
            );
            const tooltip = document.createElement('div');
            const timeLine = document.createElement('div');
            timeLine.className = styles.tooltipTime;
            timeLine.textContent = time;
            const valueLine = document.createElement('div');
            valueLine.className = styles.tooltipValue;
            valueLine.textContent = formatValue(value);
            tooltip.append(timeLine, valueLine);
            return tooltip;
          },
        },
        xAxis: {
          type: 'time',
          // a tick names a day unless the chart spans one day, so ticks are a day apart
          minInterval:
            spanSeconds > DAY_SECONDS ? DAY_SECONDS * MS_PER_SECOND : undefined,
          boundaryGap: false,
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: {
            ...labelStyle,
            hideOverlap: true,
            formatter: (timeMs: number) =>
              formatHistoryAxisTime(
                timeMs / MS_PER_SECOND,
                stepSeconds,
                spanSeconds,
              ),
          },
        },
        yAxis: {
          type: 'value',
          position: 'right',
          axisLine: { show: false },
          axisTick: { show: false },
          min: 0,
          max: AXIS_STEPS * axisStep,
          interval: axisStep,
          axisLabel: {
            ...labelStyle,
            margin: 16,
            formatter: (value: number) => formatAxisValue(value, axisStep),
          },
          splitLine: {
            lineStyle: {
              // the light theme has no token this faint
              color:
                themeName === 'dark' ? getColor('border-default') : '#e7e7e7',
            },
          },
        },
        series: [
          {
            type: 'line',
            smooth: true,
            smoothMonotone: 'x',
            // a line of one point has nothing to draw
            showSymbol: points.length === 1,
            symbol: 'circle',
            symbolSize: 8,
            itemStyle: { color: lineColor },
            lineStyle: { width: 2, color: lineColor },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  {
                    offset: 0,
                    color: chartColor.modifyAlpha(lineColor, AREA_OPACITY),
                  },
                  { offset: 1, color: chartColor.modifyAlpha(lineColor, 0) },
                ],
              },
            },
            data: points.map(({ time, value }) => [
              time * MS_PER_SECOND,
              value,
            ]),
          },
        ],
      },
      true,
    );
  }, [
    chartRef,
    chartInstanceRef,
    series,
    themeName,
    formatValue,
    formatAxisValue,
  ]);

  return <div ref={chartRef} className={styles.chart} />;
}
