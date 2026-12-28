import { useState } from 'react';
import { SegmentedControl, Typography } from '@lidofinance/lido-app-ui';

import { FormatLargeAmount } from 'shared/formatters/format-large-amount';
import { FormatPercent } from 'shared/formatters/format-percent';

import type { AllocationChartItem } from './types';
import { getBarLabel, isShareVisible } from './utils';
import {
  Bar,
  BarBlock,
  BarSegment,
  Legend,
  LegendCategory,
  LegendDot,
  LegendItem,
  Overview,
  Total,
  TotalRow,
} from './styles';

type AllocationView = 'protocol' | 'network';

const VIEW_ITEMS: { value: AllocationView; label: string }[] = [
  { value: 'protocol', label: 'By protocol' },
  { value: 'network', label: 'By network' },
];

const BAR_TITLES: Record<AllocationView, string> = {
  protocol: 'Allocation by protocol',
  network: 'Allocation by network',
};

const isAllocationView = (value: string): value is AllocationView =>
  value === 'protocol' || value === 'network';

const AllocationBar = ({
  items,
  title,
}: {
  items: AllocationChartItem[];
  title?: string;
}) => (
  <BarBlock>
    <Bar
      role="img"
      aria-label={getBarLabel(items, title)}
      data-testid="allocation-chart"
    >
      {items.map((item, index) => (
        <BarSegment
          key={`${item.name}-${index}`}
          style={{ flexGrow: item.allocation, backgroundColor: item.color }}
        />
      ))}
    </Bar>
    <Legend data-testid="allocation-legend">
      {items.map((item, index) => (
        <LegendItem key={`${item.name}-${index}`}>
          <LegendCategory>
            <LegendDot style={{ backgroundColor: item.color }} />
            <Typography as="span" variant="description" color="default">
              {item.name}
            </Typography>
          </LegendCategory>
          {isShareVisible(item) && (
            <Typography as="span" variant="description" color="secondary">
              <FormatPercent value={item.allocation} decimals="percent" />
            </Typography>
          )}
        </LegendItem>
      ))}
    </Legend>
  </BarBlock>
);

type AllocationOverviewProps = {
  totalTvlUsd?: number;
  chartData: AllocationChartItem[];
  // Without it the view tabs are hidden
  networkChartData?: AllocationChartItem[];
};

export const AllocationOverview = ({
  totalTvlUsd,
  chartData,
  networkChartData,
}: AllocationOverviewProps) => {
  const [view, setView] = useState<AllocationView>('protocol');
  const hasViews = !!networkChartData?.length;
  const activeView = hasViews ? view : 'protocol';
  const items =
    activeView === 'network' && networkChartData ? networkChartData : chartData;

  return (
    <Overview>
      <TotalRow>
        <Total data-testid="allocation-total">
          <Typography as="span" variant="h3">
            <FormatLargeAmount amount={totalTvlUsd} />
          </Typography>
          <Typography as="span" variant="description" color="secondary">
            Total TVL
          </Typography>
        </Total>
        {hasViews && (
          <SegmentedControl
            variant="ghost"
            aria-label="Allocation view"
            items={VIEW_ITEMS}
            value={activeView}
            onChange={(value) => {
              if (isAllocationView(value)) setView(value);
            }}
            dataTestId={{ root: 'allocation-view-switcher' }}
          />
        )}
      </TotalRow>
      {items.length > 0 && (
        <AllocationBar
          items={items}
          title={hasViews ? BAR_TITLES[activeView] : undefined}
        />
      )}
    </Overview>
  );
};
