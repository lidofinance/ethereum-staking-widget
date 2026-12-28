import { DataListRow } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import {
  LEND_DATA_UNAVAILABLE,
  formatRatePercent,
  formatWadPercent,
} from '../utils/format';

import styles from '../components/position-health.module.css';

import type { BorrowPreview } from './borrow-preview';

type BorrowRowsProps = {
  loanSymbol: string;
  loanDecimals: number;
  collateralSymbol: string;
  collateralDecimals: number;
  /** undefined until the market or the position is read */
  borrowApy: number | undefined;
  activeCollateral: bigint | undefined;
  debt: bigint | undefined;
  /** the LTV at which the position can be liquidated */
  lltv: bigint;
  preview: BorrowPreview;
};

/** the rate, the collateral, and the loan and the LTV after the borrow */
export const BorrowRows = ({
  loanSymbol,
  loanDecimals,
  collateralSymbol,
  collateralDecimals,
  borrowApy,
  activeCollateral,
  debt,
  lltv,
  preview,
}: BorrowRowsProps) => (
  <>
    <DataListRow label="Borrow APY" value={formatRatePercent(borrowApy)} />
    <DataListRow
      label={`Active collateral (${collateralSymbol})`}
      value={
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={activeCollateral}
          decimals={collateralDecimals}
        />
      }
    />
    <DataListRow
      label={`Loan (${loanSymbol})`}
      dataTestId={{ root: 'lend-borrow-loan' }}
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
      dataTestId={{ root: 'lend-borrow-ltv' }}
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
