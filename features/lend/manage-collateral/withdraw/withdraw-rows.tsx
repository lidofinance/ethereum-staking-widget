import { DataListRow } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { LEND_DATA_UNAVAILABLE, formatWadPercent } from '../../utils/format';

import styles from '../../components/position-health.module.css';

import type { WithdrawPreview } from './withdraw-preview';

type WithdrawRowsProps = {
  collateralSymbol: string;
  collateralDecimals: number;
  loanSymbol: string;
  loanDecimals: number;
  /** undefined until the position is read */
  collateral: bigint | undefined;
  debt: bigint | undefined;
  /** the LTV at which the position can be liquidated */
  lltv: bigint;
  preview: WithdrawPreview;
};

/** the collateral, the loan and the LTV of the position after the withdrawal */
export const WithdrawRows = ({
  collateralSymbol,
  collateralDecimals,
  loanSymbol,
  loanDecimals,
  collateral,
  debt,
  lltv,
  preview,
}: WithdrawRowsProps) => (
  <>
    <DataListRow
      label={`Collateral (${collateralSymbol})`}
      dataTestId={{ root: 'lend-withdraw-collateral-balance' }}
      value={
        <>
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={collateral}
            decimals={collateralDecimals}
          />
          {preview.collateralAfter !== undefined && (
            <>
              {' → '}
              <FormatToken
                fallback={LEND_DATA_UNAVAILABLE}
                amount={preview.collateralAfter}
                decimals={collateralDecimals}
              />
            </>
          )}
        </>
      }
    />
    <DataListRow
      label={`Loan (${loanSymbol})`}
      value={
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={debt}
          decimals={loanDecimals}
        />
      }
    />
    <DataListRow
      label="LTV"
      dataTestId={{ root: 'lend-withdraw-collateral-ltv' }}
      value={
        <>
          <span className={styles.health} data-level={preview.healthLevelNow}>
            {formatWadPercent(preview.ltvNow)}
          </span>
          {preview.collateralAfter !== undefined && (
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
