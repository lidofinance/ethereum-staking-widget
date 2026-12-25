import { DataListRow } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import {
  LEND_DATA_UNAVAILABLE,
  formatRatePercent,
  formatWadPercent,
} from '../utils/format';

import styles from '../components/position-health.module.css';

import type { HealthLevel } from 'modules/lend';

/** a figure of the position now and after the form, when it changes */
type Change<Value> = { now: Value | undefined; after: Value | undefined };

type RepayRowsProps = {
  loanSymbol: string;
  loanDecimals: number;
  collateralSymbol: string;
  collateralDecimals: number;
  /** undefined until the market is read */
  borrowApy: number | undefined;
  collateral: Change<bigint>;
  debt: Change<bigint>;
  ltv: Change<bigint>;
  healthLevel: Change<HealthLevel>;
  /** the LTV at which the position can be liquidated */
  lltv: bigint;
};

type AmountChangeProps = { change: Change<bigint>; decimals: number };

const AmountChange = ({ change, decimals }: AmountChangeProps) => (
  <>
    <FormatToken
      fallback={LEND_DATA_UNAVAILABLE}
      amount={change.now}
      decimals={decimals}
    />
    {change.after !== undefined && (
      <>
        {' → '}
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={change.after}
          decimals={decimals}
        />
      </>
    )}
  </>
);

/** the rate, and the collateral, the loan and the LTV after the form */
export const RepayRows = ({
  loanSymbol,
  loanDecimals,
  collateralSymbol,
  collateralDecimals,
  borrowApy,
  collateral,
  debt,
  ltv,
  healthLevel,
  lltv,
}: RepayRowsProps) => (
  <>
    <DataListRow label="Borrow APY" value={formatRatePercent(borrowApy)} />
    <DataListRow
      label={`Collateral (${collateralSymbol})`}
      dataTestId={{ root: 'lend-repay-collateral' }}
      value={<AmountChange change={collateral} decimals={collateralDecimals} />}
    />
    <DataListRow
      label={`Loan (${loanSymbol})`}
      dataTestId={{ root: 'lend-repay-loan' }}
      value={<AmountChange change={debt} decimals={loanDecimals} />}
    />
    <DataListRow
      label="LTV"
      dataTestId={{ root: 'lend-repay-ltv' }}
      value={
        <>
          <span className={styles.health} data-level={healthLevel.now}>
            {formatWadPercent(ltv.now)}
          </span>
          {ltv.after !== undefined && (
            <>
              {' → '}
              <span className={styles.health} data-level={healthLevel.after}>
                {formatWadPercent(ltv.after)}
              </span>
            </>
          )}
        </>
      }
    />
    <DataListRow label="Liquidation LTV" value={formatWadPercent(lltv)} />
  </>
);
