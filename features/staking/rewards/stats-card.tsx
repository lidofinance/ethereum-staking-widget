import { Fragment, type ReactNode } from 'react';
import {
  BodyLarge,
  Card,
  DataList,
  DataListRow,
  Description,
  Divider,
  Stack,
  StatItem,
  downQuery,
} from '@lidofinance/lido-app-ui';

import { FormatPercent, FormatPrice, FormatToken } from 'shared/formatters';
import { useMediaQuery } from 'shared/hooks';
import { Loader } from 'shared/components/loader';

import { useRewards } from './rewards-context';

const label = (text: ReactNode) => (
  <BodyLarge as="span" color="secondary">
    {text}
  </BodyLarge>
);

const subValue = (value: ReactNode) => (
  <Description as="span" color="secondary">
    {value}
  </Description>
);

// a fiat value the backend has no price for is left out, not "N/A"
const fiatSubValue = (amount: number | undefined, currency: string) =>
  amount !== undefined &&
  subValue(<FormatPrice amount={amount} currency={currency} />);

type Stat = {
  label: string;
  info?: string;
  loading: boolean;
  value: ReactNode;
  subValue?: ReactNode;
  testIds: { root: string; value: string; subValue?: string };
};

const useStats = (): Stat[] => {
  const { stats, history, filters } = useRewards();
  const currency = filters.currency.code;
  return [
    {
      label: 'stETH balance',
      loading: stats.isBalanceLoading,
      // the label names the token: the amount goes bare
      value: <FormatToken amount={stats.balance} />,
      subValue: fiatSubValue(stats.balanceFiat, currency),
      testIds: {
        root: 'stEthBalanceBlock',
        value: 'stEthBalance',
        subValue: 'stEthBalanceIn$',
      },
    },
    {
      label: 'stETH rewarded',
      loading: history.isLoading,
      value: (
        <>
          {!!stats.rewarded && stats.rewarded > 0n && '+'}
          <FormatToken amount={stats.rewarded} />
        </>
      ),
      subValue: fiatSubValue(stats.rewardedFiat, currency),
      testIds: {
        root: 'stEthRewardedBlock',
        value: 'stEthRewarded',
        subValue: 'stEthRewardedIn$',
      },
    },
    {
      label: 'Average APR *',
      info: 'APR on stETH over your staking period',
      loading: history.isLoading,
      value: <FormatPercent value={stats.averageApr} decimals="percent" />,
      testIds: { root: 'averageAprBlock', value: 'averageApr' },
    },
    {
      label: 'stETH price',
      loading: history.isLoading,
      value: <FormatPrice amount={stats.price} currency={currency} />,
      subValue: subValue(
        <FormatToken
          amount={stats.stethEthRate}
          symbol="ETH"
          maxDecimalDigits={7}
          showAmountTip={false}
        />,
      ),
      testIds: {
        root: 'stEthPriceBlock',
        value: 'stEthPrice',
        subValue: 'ethRate',
      },
    },
  ];
};

// four stats in a row need the desktop width; a long balance is cut below it
const STATS_LIST_QUERY = downQuery('lg');

type StatsListProps = { stats: Stat[] };

// one row a stat, the value at the end
const StatsList = ({ stats }: StatsListProps) => (
  <DataList divided flush>
    {stats.map((stat) => (
      <DataListRow
        key={stat.label}
        label={label(stat.label)}
        info={stat.info}
        value={
          <Loader isLoading={stat.loading} width={80}>
            <Stack as="span" gap={0} align="end">
              <BodyLarge
                as="span"
                weight="semibold"
                data-testid={stat.testIds.value}
              >
                {stat.value}
              </BodyLarge>
              {stat.subValue && (
                <span data-testid={stat.testIds.subValue}>{stat.subValue}</span>
              )}
            </Stack>
          </Loader>
        }
        dataTestId={{ root: stat.testIds.root }}
      />
    ))}
  </DataList>
);

export const StatsCard = () => {
  const stats = useStats();
  const isList = useMediaQuery(STATS_LIST_QUERY);

  return (
    <Card align="stretch" dataTestId={{ root: 'topCard' }}>
      {isList ? (
        <StatsList stats={stats} />
      ) : (
        <Stack direction="row" gap={32}>
          {stats.map((stat, index) => (
            <Fragment key={stat.label}>
              {index > 0 && <Divider orientation="vertical" />}
              <StatItem
                size="small"
                align="left"
                label={label(stat.label)}
                info={stat.info}
                loading={stat.loading}
                value={stat.value}
                subValue={stat.subValue}
                dataTestId={stat.testIds}
              />
            </Fragment>
          ))}
        </Stack>
      )}
    </Card>
  );
};
