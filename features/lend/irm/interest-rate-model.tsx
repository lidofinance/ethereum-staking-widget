import { Suspense } from 'react';
import {
  Button,
  Copy,
  DataListRow,
  H2,
  IconArrowNarrowUpRight,
  MessageBox,
  Skeleton,
  Stack,
  TextLink,
  trimHex,
} from '@lidofinance/lido-app-ui';

import { useLendRateModel } from 'modules/lend';
import { getEtherscanAddressLink } from 'utils/etherscan';
import { lazyWithReload } from 'shared/missing-chunk';

import { LoanUsd } from '../components/loan-usd';
import { formatPlainPercent, formatWadPercent } from '../utils/format';

import lendStyles from '../lend.module.css';
import styles from './rate-model.module.css';

import type { ReactNode } from 'react';
import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

const RateChart = lazyWithReload(() => import('./rate-chart'));

const CHART_HEIGHT = 248;
const ADDRESS_SYMBOLS = 4;

type InterestRateModelProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
};

/** how the borrow rate follows utilization: the model's figures and its curve */
export const InterestRateModel = ({
  marketId,
  snapshot,
}: InterestRateModelProps) => {
  const { data: rateModel, isLoading, refetch } = useLendRateModel(marketId);
  const chartSkeleton = <Skeleton variant="block" height={CHART_HEIGHT} />;

  const targetLabel = formatPlainPercent(rateModel?.target.utilizationPercent);
  const currentLabel = formatWadPercent(rateModel?.utilizationWad);
  const capLabel =
    rateModel && rateModel.capApy === undefined
      ? 'No cap'
      : formatPlainPercent(rateModel?.capApy);
  const getFieldValue = (skeletonWidth: number, value: ReactNode) =>
    isLoading ? <Skeleton width={skeletonWidth} /> : value;

  return (
    <Stack as="section" gap={16} data-testid="lend-rate-model">
      <H2 className={lendStyles.sectionTitle}>Interest Rate Model</H2>
      <div className={styles.panel}>
        <div className={styles.fields}>
          <DataListRow
            label="Target utilization"
            value={getFieldValue(40, targetLabel)}
          />
          <DataListRow
            label="Current utilization"
            value={getFieldValue(56, currentLabel)}
          />
          <DataListRow
            label="Borrow amount to target utilization"
            info="Borrow amount to target utilization = max(0, Target utilization × Total supply − Total borrow)"
            value={getFieldValue(
              72,
              <LoanUsd
                marketId={marketId}
                amount={rateModel?.borrowToTarget}
                isShortened
              />,
            )}
          />
          <DataListRow
            label="Current borrow APY cap"
            info="Current borrow APY cap = maximum borrow rate of the rate model, converted to APY"
            value={getFieldValue(48, capLabel)}
          />
          <DataListRow
            label="Interest rate model"
            value={getFieldValue(
              136,
              rateModel && (
                <Stack as="span" direction="row" inline align="center" gap={4}>
                  {trimHex(rateModel.implementation, ADDRESS_SYMBOLS)}
                  <Copy
                    text={rateModel.implementation}
                    labels={{ copy: 'Copy interest rate model address' }}
                  />
                  <TextLink
                    href={getEtherscanAddressLink(
                      snapshot.chainId,
                      rateModel.implementation,
                    )}
                    variant="secondary"
                    aria-label="View interest rate model on explorer"
                    icon={<IconArrowNarrowUpRight />}
                  />
                </Stack>
              ),
            )}
          />
        </div>
        <div className={styles.chartSlot}>
          {isLoading ? (
            <div role="status" aria-label="Loading interest rate model">
              {chartSkeleton}
            </div>
          ) : rateModel ? (
            <Suspense fallback={chartSkeleton}>
              <RateChart
                rateModel={rateModel}
                currentLabel={currentLabel}
                targetLabel={targetLabel}
                capLabel={capLabel}
              />
            </Suspense>
          ) : (
            <MessageBox
              role="alert"
              variant="error"
              action={
                <Button size="small" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            >
              Couldn&apos;t load rate model
            </MessageBox>
          )}
        </div>
      </div>
    </Stack>
  );
};
