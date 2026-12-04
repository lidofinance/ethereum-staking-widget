import type { ReactNode } from 'react';
import { BodyLarge, Card, Description } from '@lidofinance/lido-app-ui';

import { FormatPercent, FormatPrice, FormatToken } from 'shared/formatters';

import { useRewards } from './rewards-context';
import { Stat, StatDivider, StatsRow } from './styles';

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

export const StatsCard = () => {
  const { stats, history, filters } = useRewards();
  const currency = filters.currency.code;

  return (
    <Card align="stretch" dataTestId={{ root: 'topCard' }}>
      <StatsRow>
        <Stat
          label={label('stETH balance')}
          loading={stats.isBalanceLoading}
          // the label names the token: the amount goes bare
          value={<FormatToken amount={stats.balance} />}
          subValue={fiatSubValue(stats.balanceFiat, currency)}
          dataTestId={{
            root: 'stEthBalanceBlock',
            value: 'stEthBalance',
            subValue: 'stEthBalanceIn$',
          }}
        />
        <StatDivider />
        <Stat
          label={label('stETH rewarded')}
          loading={history.isLoading}
          value={
            <>
              {!!stats.rewarded && stats.rewarded > 0n && '+'}
              <FormatToken amount={stats.rewarded} />
            </>
          }
          subValue={fiatSubValue(stats.rewardedFiat, currency)}
          dataTestId={{
            root: 'stEthRewardedBlock',
            value: 'stEthRewarded',
            subValue: 'stEthRewardedIn$',
          }}
        />
        <StatDivider />
        <Stat
          label={label('Average APR *')}
          info="APR on stETH over your staking period"
          loading={history.isLoading}
          value={<FormatPercent value={stats.averageApr} decimals="percent" />}
          dataTestId={{ root: 'averageAprBlock', value: 'averageApr' }}
        />
        <StatDivider />
        <Stat
          label={label('stETH price')}
          loading={history.isLoading}
          value={<FormatPrice amount={stats.price} currency={currency} />}
          subValue={subValue(
            <FormatToken
              amount={stats.stethEthRate}
              symbol="ETH"
              maxDecimalDigits={7}
              showAmountTip={false}
            />,
          )}
          dataTestId={{
            root: 'stEthPriceBlock',
            value: 'stEthPrice',
            subValue: 'ethRate',
          }}
        />
      </StatsRow>
    </Card>
  );
};
