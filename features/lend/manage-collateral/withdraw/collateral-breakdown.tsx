import { Stack } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { LEND_DATA_UNAVAILABLE } from '../../utils/format';
import { roundAmountUp } from '../../utils/round-amount';
import { SHOWN_AMOUNT_DIGITS } from './withdraw-slider';

import styles from '../manage-collateral.module.css';

import type { BreakdownValue, WithdrawBreakdown } from './withdraw-amounts';

type BreakdownRowProps = {
  label: string;
  value: BreakdownValue;
  decimals: number;
  /** a part of the row above it */
  isPart?: boolean;
  testId: string;
};

const BreakdownRow = ({
  label,
  value: { before, after },
  decimals,
  isPart = false,
  testId,
}: BreakdownRowProps) => (
  <li className={styles.breakdownRow} data-part={isPart} data-testid={testId}>
    <span>{label}</span>
    <span>
      <FormatToken
        fallback={LEND_DATA_UNAVAILABLE}
        amount={before}
        decimals={decimals}
        showAmountTip={false}
      />
      {after !== undefined && (
        <>
          {' → '}
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={after}
            decimals={decimals}
            showAmountTip={false}
          />
        </>
      )}
    </span>
  </li>
);

type CollateralBreakdownProps = {
  /** undefined until the position is read */
  breakdown: WithdrawBreakdown | undefined;
  symbol: string;
  decimals: number;
  /** set when the minimum for a loan, not the debt, holds the collateral */
  activeFloor: bigint | undefined;
  /** false for a position without debt: then nothing is held by it */
  hasDebt: boolean;
};

/** what the withdraw limit is made of: the text of its tooltip */
export const CollateralBreakdown = ({
  breakdown,
  symbol,
  decimals,
  activeFloor,
  hasDebt,
}: CollateralBreakdownProps) => (
  <Stack gap={12} data-testid="lend-collateral-breakdown">
    <span>
      The most you can withdraw while keeping your position healthy. Every
      withdrawal takes all unlocked maturing and non-maturing collateral first,
      so it can’t be smaller than their sum. Anything above that comes from
      active collateral.
    </span>
    {activeFloor !== undefined && (
      <span>
        While you have debt, at least{' '}
        <FormatToken
          // rounded up: the shown amount is enough to stay
          amount={roundAmountUp(activeFloor, decimals, SHOWN_AMOUNT_DIGITS)}
          symbol={symbol}
          decimals={decimals}
          showAmountTip={false}
        />{' '}
        must stay as active collateral.
      </span>
    )}
    {breakdown && (
      <>
        <span>Collateral breakdown, {symbol}</span>
        <ul className={styles.breakdown}>
          {breakdown.maturing && (
            <BreakdownRow
              label="Maturing"
              value={breakdown.maturing}
              decimals={decimals}
              testId="lend-breakdown-maturing"
            />
          )}
          {breakdown.nonMaturing && (
            <BreakdownRow
              label="Non-maturing"
              value={breakdown.nonMaturing}
              decimals={decimals}
              testId="lend-breakdown-non-maturing"
            />
          )}
          <BreakdownRow
            label="Active"
            value={breakdown.active}
            decimals={decimals}
            testId="lend-breakdown-active"
          />
          <BreakdownRow
            label={hasDebt ? 'Locked by debt' : 'Locked'}
            value={breakdown.locked}
            decimals={decimals}
            isPart
            testId="lend-breakdown-locked"
          />
          <BreakdownRow
            label="Withdrawable"
            value={breakdown.withdrawable}
            decimals={decimals}
            isPart
            testId="lend-breakdown-withdrawable"
          />
        </ul>
      </>
    )}
  </Stack>
);
