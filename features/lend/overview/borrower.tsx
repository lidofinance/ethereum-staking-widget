import { Button, InfoTooltip, Stack } from '@lidofinance/lido-app-ui';

import { getHealthLevel, ltvWad } from 'modules/lend';
import { FormatToken } from 'shared/formatters';

import { LoanUsd } from '../components/loan-usd';
import { LEND_MARKET_CONTENT } from '../consts';
import {
  formatHealthFactor,
  formatWadPercent,
  LEND_DATA_UNAVAILABLE,
} from '../utils/format';
import { CollateralStatus } from './collateral-status';
import { Spread } from './spread';

import styles from './overview.module.css';

import type { HealthLevel } from 'modules/lend';
import type { PositionRowProps } from './lender';

const HEALTH_LEVEL_LABELS: Record<HealthLevel, string> = {
  safe: 'Safe',
  moderate: 'Moderate',
  risky: 'Risky',
};

/** the account's collateral, debt and distance to liquidation */
type BorrowerProps = PositionRowProps & {
  /** opens the collateral forms; no button without it */
  onManageCollateral?: () => void;
  /** opens the repay form; no button without it */
  onRepay?: () => void;
};

export const Borrower = ({
  marketId,
  snapshot,
  position,
  onManageCollateral,
  onRepay,
}: BorrowerProps) => {
  const { loanDecimals, collateralDecimals, lltv } = snapshot.market;
  const { debtAssets, collateral, healthFactorHundredths, totalValue } =
    position;
  const { marketLoanSymbol, collateralSymbol } = LEND_MARKET_CONTENT[marketId];
  // liquidation counts every part of the collateral, so the whole of it is used
  const healthLevel = getHealthLevel(debtAssets, totalValue, lltv);
  const healthFactor = formatHealthFactor(debtAssets, healthFactorHundredths);
  const currentLtv = ltvWad(debtAssets, totalValue);

  return (
    <div className={styles.balanceRow}>
      <div className={styles.column}>
        <div className={styles.label}>
          Collateral, {collateralSymbol}
          <CollateralStatus
            position={position}
            collateralDecimals={collateralDecimals}
          />
        </div>
        <Stack direction="row" gap={16} align="center" justify="between" wrap>
          <div className={styles.amountRow}>
            <FormatToken
              fallback={LEND_DATA_UNAVAILABLE}
              amount={collateral}
              decimals={collateralDecimals}
            />
            <span className={styles.usdAmount}>
              <LoanUsd marketId={marketId} amount={totalValue} />
            </span>
          </div>
          {onManageCollateral && (
            <Button
              size="small"
              variant="outline"
              onClick={onManageCollateral}
              data-testid="lend-open-collateral"
            >
              Manage collateral
            </Button>
          )}
        </Stack>
      </div>
      <div className={styles.column}>
        <div className={styles.label}>Debt, {marketLoanSymbol}</div>
        <Stack direction="row" gap={16} align="center" justify="between" wrap>
          <div className={styles.amountRow}>
            <FormatToken
              fallback={LEND_DATA_UNAVAILABLE}
              amount={debtAssets}
              decimals={loanDecimals}
            />
            <span className={styles.usdAmount}>
              <LoanUsd marketId={marketId} amount={debtAssets} />
            </span>
          </div>
          {onRepay && !!debtAssets && (
            <Button
              size="small"
              variant="outline"
              onClick={onRepay}
              data-testid="lend-open-repay"
            >
              Repay
            </Button>
          )}
        </Stack>
      </div>
      <div className={styles.column}>
        <div className={styles.label}>Position health</div>
        <div className={styles.healthRows}>
          <div className={styles.healthRow}>
            <span className={styles.healthRowLabel}>Health factor</span>
            <Stack as="span" direction="row" align="center" gap={4} inline>
              <span className={styles.health} data-level={healthLevel}>
                {healthFactor}
              </span>
              <InfoTooltip
                aria-label="About health factor"
                position="right"
                tone="tertiary"
                content={
                  <Stack gap={8}>
                    <span>
                      Health Factor measures how close your position is to
                      liquidation. <b>Below 1.0, it can be liquidated</b>.
                      Higher number means bigger safety margin.
                    </span>
                    <span>Health Factor = (Collateral × LLTV) / Debt</span>
                    <span>
                      Collateral:{' '}
                      <FormatToken
                        fallback={LEND_DATA_UNAVAILABLE}
                        amount={collateral}
                        decimals={collateralDecimals}
                        symbol={collateralSymbol}
                        showAmountTip={false}
                      />
                    </span>
                    <span>LLTV: {formatWadPercent(lltv)}</span>
                    <span>
                      Debt:{' '}
                      <FormatToken
                        fallback={LEND_DATA_UNAVAILABLE}
                        amount={debtAssets}
                        decimals={loanDecimals}
                        symbol={marketLoanSymbol}
                        showAmountTip={false}
                      />
                    </span>
                    <span>
                      Health Factor: {healthFactor}
                      {healthLevel && ` (${HEALTH_LEVEL_LABELS[healthLevel]})`}
                    </span>
                    <span>
                      All deposited collateral counts here, including collateral
                      still activating. Only active collateral raises your
                      borrow limit — any deposit protects your position from
                      liquidation immediately.
                    </span>
                  </Stack>
                }
              />
            </Stack>
          </div>
          <div className={styles.healthRow}>
            <span className={styles.healthRowLabel}>Current LTV</span>
            <span className={styles.health} data-level={healthLevel}>
              {formatWadPercent(currentLtv)}
            </span>
          </div>
          <div className={styles.healthRow}>
            <span className={styles.healthRowLabel}>Carry spread</span>
            <Spread
              marketId={marketId}
              kind="carrySpread"
              borrowApy={snapshot.rates?.borrowApy}
              ltv={currentLtv}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
