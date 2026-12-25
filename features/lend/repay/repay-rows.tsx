import { DataListRow } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import {
  LEND_DATA_UNAVAILABLE,
  formatRatePercent,
  formatWadPercent,
} from '../utils/format';

import styles from '../components/position-health.module.css';

import type { RepayPreview } from './repay-preview';

type RepayRowsProps = {
  loanSymbol: string;
  loanDecimals: number;
  collateralSymbol: string;
  collateralDecimals: number;
  /** undefined until the market or the position is read */
  borrowApy: number | undefined;
  collateral: bigint | undefined;
  debt: bigint | undefined;
  /** the LTV at which the position can be liquidated */
  lltv: bigint;
  preview: RepayPreview;
};

/** the rate, the collateral, and the loan and the LTV after the repay */
export const RepayRows = ({
  loanSymbol,
  loanDecimals,
  collateralSymbol,
  collateralDecimals,
  borrowApy,
  collateral,
  debt,
  lltv,
  preview,
}: RepayRowsProps) => (
  <>
    <DataListRow label="Borrow APY" value={formatRatePercent(borrowApy)} />
    <DataListRow
      label={`Collateral (${collateralSymbol})`}
      value={
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={collateral}
          decimals={collateralDecimals}
        />
      }
    />
    <DataListRow
      label={`Loan (${loanSymbol})`}
      dataTestId={{ root: 'lend-repay-loan' }}
      value={
        <>
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={debt}
            decimals={loanDecimals}
          />
          {preview.debtAfter !== undefined && (
            <>
              {' → '}
              <FormatToken
                fallback={LEND_DATA_UNAVAILABLE}
                amount={preview.debtAfter}
                decimals={loanDecimals}
              />
            </>
          )}
        </>
      }
    />
    <DataListRow
      label="LTV"
      dataTestId={{ root: 'lend-repay-ltv' }}
      value={
        <>
          <span className={styles.health} data-level={preview.healthLevelNow}>
            {formatWadPercent(preview.ltvNow)}
          </span>
          {preview.debtAfter !== undefined && (
            <>
              {' → '}
              <span
                className={styles.health}
                data-level={preview.healthLevelAfter}
              >
                {formatWadPercent(preview.ltvAfter)}
              </span>
            </>
          )}
        </>
      }
    />
    <DataListRow label="Liquidation LTV" value={formatWadPercent(lltv)} />
  </>
);
