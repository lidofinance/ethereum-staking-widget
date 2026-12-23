import {
  BodyLarge,
  Card,
  DataListRow,
  H2,
  Skeleton,
  Stack,
} from '@lidofinance/lido-app-ui';

import {
  WAD,
  liquidationIncentiveFactor,
  useLendIndexerMarket,
} from 'modules/lend';
import { FormatToken } from 'shared/formatters';

import { formatWadPercent, LEND_DATA_UNAVAILABLE } from '../utils/format';

import lendStyles from '../lend.module.css';
import styles from './overview.module.css';

import type { LendMarketSnapshot } from 'modules/lend';

type LiquidationsProps = { snapshot: LendMarketSnapshot };

export const Liquidations = ({ snapshot }: LiquidationsProps) => {
  const { lltv, id: marketSlug, loanSymbol, loanDecimals } = snapshot.market;
  const { data: indexerMarket, isPending } = useLendIndexerMarket(marketSlug);
  // an indexer that does not track the bad debt has no row for it
  const hasBadDebtRow =
    !indexerMarket || indexerMarket.realizedBadDebt !== undefined;

  return (
    <Stack as="section" gap={16}>
      <H2 className={lendStyles.sectionTitle}>Risks</H2>
      <Card>
        <Stack gap={16} className={styles.riskGroup}>
          <BodyLarge weight="semibold">Liquidations</BodyLarge>
          <div className={styles.riskColumns}>
            <Stack gap={12}>
              <DataListRow
                label="Max LTV"
                value={formatWadPercent(snapshot.maxLtv)}
              />
              <DataListRow
                label="Liquidation Loan-To-Value (LLTV)"
                value={formatWadPercent(lltv)}
              />
              <DataListRow
                label="Liquidation penalty"
                value={formatWadPercent(liquidationIncentiveFactor(lltv) - WAD)}
              />
            </Stack>
            {hasBadDebtRow && (
              <Stack gap={12}>
                <DataListRow
                  label="Realized Bad Debt"
                  value={
                    isPending ? (
                      <Skeleton width={96} />
                    ) : (
                      <FormatToken
                        fallback={LEND_DATA_UNAVAILABLE}
                        amount={indexerMarket?.realizedBadDebt}
                        decimals={loanDecimals}
                        symbol={loanSymbol}
                      />
                    )
                  }
                />
              </Stack>
            )}
          </div>
        </Stack>
      </Card>
    </Stack>
  );
};
