import { lazy, Suspense, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePublicClient } from 'wagmi';
import {
  Button,
  IconArrowNarrowUpRight,
  Copy,
  DataListRow,
  MessageBox,
  Skeleton,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { STRATEGY_IMMUTABLE } from 'consts/react-query-strategies';
import { readLendIrm, type MarketSnapshot } from 'modules/lend/reads';
import { getEtherscanAddressLink } from 'utils/etherscan';
import { lendKeys } from '../data/query-keys';
import {
  Amount,
  marketTokens,
  percent,
  usdCompact,
  wadPercent,
  shortPercent,
  useLoanPrice,
} from '../display';
import { StaleNotice } from '../load-status';
import type { LendMarketId } from '../routing/pages';
import { ChartSlot, Fields, Heading, Info, Panel } from './styles';

const RateChart = lazy(() => import('./rate-chart'));

const loading = <Skeleton variant="block" height={248} />;

const labelWithInfo = (label: string, content: string) => (
  <Stack as="span" direction="row" gap={4} inline align="center">
    {label}
    <Info
      aria-label={`About ${label.toLowerCase()}`}
      content={content}
      position="top"
    />
  </Stack>
);

export const InterestRateModel = ({
  id,
  snapshot,
}: {
  id: LendMarketId;
  snapshot: MarketSnapshot;
}) => {
  const { chainId, deployment, market, blockNumber } = snapshot;
  const client = usePublicClient({ chainId });
  const price = useLoanPrice(id);
  const model = useQuery({
    ...STRATEGY_IMMUTABLE,
    queryKey: [
      ...lendKeys.market({ chainId, deployment, marketId: market.marketId }),
      'irm',
      !!snapshot.rates,
    ],
    queryFn: async () => {
      if (!client) throw new Error('Missing Lend client');
      return {
        blockNumber,
        utilization: snapshot.utilizationWad,
        curve: await readLendIrm(client, snapshot),
      };
    },
    enabled: !!client && !!snapshot.rates,
    gcTime: 0,
    retry: false,
  });
  const { isEnabled, refetch, data: latest } = model;
  useEffect(() => {
    if (isEnabled && latest?.blockNumber !== blockNumber) {
      void refetch({ cancelRefetch: false });
    }
  }, [isEnabled, refetch, latest?.blockNumber, blockNumber]);

  const data = isEnabled && model.isSuccess ? latest?.curve : undefined;
  const delayed = latest && blockNumber > latest.blockNumber + 1n;
  const symbol = marketTokens(id).loan;
  const target = data ? shortPercent(data.target.utilization) : '—';
  const current = data ? wadPercent(latest?.utilization) : '—';
  const cap = data?.capApy === undefined ? 'No cap' : percent(data.capApy);
  const field = (width: number, content: React.ReactNode) =>
    model.isLoading ? <Skeleton width={width} /> : data ? content : '—';
  return (
    <Stack as="section" gap={20} aria-busy={model.isFetching} data-testid="irm">
      <Heading>Interest Rate Model</Heading>
      {data && delayed && (
        <StaleNotice retry={() => void refetch({ cancelRefetch: false })} />
      )}
      <Panel>
        <Fields>
          <DataListRow label="Target utilization" value={field(40, target)} />
          <DataListRow label="Current utilization" value={field(56, current)} />
          <DataListRow
            label={labelWithInfo(
              'Borrow amount to target utilization',
              'Borrow amount to target utilization = max(0, Target utilization × Total supply − Total borrow)',
            )}
            value={field(
              72,
              price !== undefined ? (
                usdCompact(data?.borrowToTarget, market.loanDecimals, price)
              ) : (
                <span>
                  <Amount
                    value={data?.borrowToTarget}
                    decimals={market.loanDecimals}
                    symbol={symbol}
                  />{' '}
                  {symbol}
                </span>
              ),
            )}
          />
          <DataListRow
            label={labelWithInfo(
              'Current borrow APY cap',
              'Current borrow APY cap = maximum borrow rate of the rate model, converted to APY',
            )}
            value={field(48, cap)}
          />
          <DataListRow
            label="Interest rate model"
            value={field(
              136,
              data && (
                <>
                  <span>
                    {data.implementation.slice(0, 5)}...
                    {data.implementation.slice(-4)}
                  </span>
                  <Copy
                    text={data.implementation}
                    labels={{ copy: 'Copy interest rate model address' }}
                  />
                  <TextLink
                    href={getEtherscanAddressLink(chainId, data.implementation)}
                    variant="secondary"
                    aria-label="View interest rate model on explorer"
                    icon={<IconArrowNarrowUpRight />}
                  />
                </>
              ),
            )}
          />
        </Fields>
        <ChartSlot>
          {model.isLoading ? (
            <div role="status" aria-label="Loading interest rate model">
              {loading}
            </div>
          ) : data ? (
            <Suspense fallback={loading}>
              <RateChart
                model={data}
                current={current}
                target={target}
                cap={cap}
              />
            </Suspense>
          ) : (
            <MessageBox
              role="alert"
              variant="error"
              action={
                isEnabled && (
                  <Button size="small" onClick={() => void refetch()}>
                    Try again
                  </Button>
                )
              }
            >
              Couldn&apos;t load rate model
            </MessageBox>
          )}
        </ChartSlot>
      </Panel>
    </Stack>
  );
};
