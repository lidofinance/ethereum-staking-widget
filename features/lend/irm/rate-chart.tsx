import { useEffect, useRef, useState } from 'react';
import { useThemeToggle } from '@lidofinance/lido-app-ui';
import { init, use as registerCharts } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

import type { IrmSnapshot } from 'modules/lend/reads';
import { percent } from '../display';
import {
  AxisLabel,
  Cap,
  ChartCanvas,
  ChartTag,
  Layer,
  Marker,
  Plot,
  TargetLabel,
} from './rate-chart.styles';

registerCharts([LineChart, GridComponent, SVGRenderer]);

const stepFor = (max: number) => {
  if (!max) return 1;
  const raw = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  return (
    (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) *
    magnitude
  );
};

type Props = {
  model: IrmSnapshot;
  current: string;
  target: string;
  cap: string;
};

export default function RateChart({ model, current, target, cap }: Props) {
  const node = useRef<HTMLDivElement>(null);
  const { themeName } = useThemeToggle();
  const [width, setWidth] = useState(0);
  const step = stepFor(
    model.points.reduce(
      (high, p) => Math.max(high, p.borrowApy, p.supplyApy),
      model.capApy ?? 0,
    ),
  );
  const top = 3 * step;
  const currentX = ((width - 56) * model.current.utilization) / 100;
  const capY = 34 + 180 * (1 - (model.capApy ?? 0) / top);
  const currentLeft = currentX - (model.current.utilization > 50 ? 120 : 0);
  const overlaps = capY - 12 < 32 && capY + 12 > 8 && currentLeft < 96;

  useEffect(() => {
    const container = node.current;
    if (!container) return;
    const chart = init(container, undefined, { renderer: 'svg' });
    const style = getComputedStyle(container);
    const color = (key: string) =>
      style.getPropertyValue(`--lido-app-ui-color-${key}`).trim();
    const digits = step >= 1 ? 0 : Math.min(2, Math.ceil(-Math.log10(step)));
    chart.setOption({
      animation: false,
      grid: { top: 34, right: 56, bottom: 34, left: 0 },
      xAxis: { type: 'value', min: 0, max: 100, show: false },
      yAxis: {
        type: 'value',
        position: 'right',
        axisLine: { show: false },
        axisTick: { show: false },
        min: 0,
        max: top,
        interval: step,
        axisLabel: {
          margin: 16,
          color: color('text-tertiary'),
          fontFamily: style.fontFamily,
          fontSize: 12,
          formatter: (value: number) =>
            value === 0 ? '0' : percent(value, digits),
        },
        splitLine: {
          lineStyle: {
            color: themeName === 'dark' ? color('border-default') : '#e7e7e7',
          },
        },
      },
      series: (['supplyApy', 'borrowApy'] as const).map((key) => ({
        type: 'line',
        silent: true,
        showSymbol: false,
        lineStyle: {
          width: 2,
          color: color(key === 'borrowApy' ? 'text-active' : 'text-tertiary'),
          cap: 'round',
          join: 'round',
        },
        data: model.points.map((point) => [point.utilization, point[key]]),
      })),
    });
    const observer = new ResizeObserver(() => {
      chart.resize();
      setWidth(container.clientWidth);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [model, themeName, step, top]);

  return (
    <Plot data-testid="irm-chart">
      <ChartCanvas ref={node} aria-hidden="true" />
      <Layer>
        {model.capApy !== undefined && (
          <>
            <Cap style={{ top: capY }} />
            <ChartTag
              variant="info"
              style={{ top: overlaps ? capY + 4 : capY - 12 }}
            >
              Cap ({cap})
            </ChartTag>
          </>
        )}
        <AxisLabel>0</AxisLabel>
        <TargetLabel style={{ left: `${model.target.utilization}%` }}>
          {target}
        </TargetLabel>
        {(['current', 'target'] as const).map((key) => {
          const utilization = model[key].utilization;
          const active = key === 'current';
          return (
            <Marker
              key={key}
              $current={active}
              style={{ left: `${utilization}%` }}
            >
              <ChartTag
                variant={active ? 'success' : 'default'}
                style={{
                  top: active ? 8 : 40,
                  transform: utilization > 50 ? 'translateX(-100%)' : undefined,
                }}
              >
                {active ? `Current (${current})` : `Target (${target})`}
              </ChartTag>
            </Marker>
          );
        })}
      </Layer>
    </Plot>
  );
}
