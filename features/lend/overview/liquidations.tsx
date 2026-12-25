import { DataListRow, Skeleton, Stack } from '@lidofinance/lido-app-ui';

import {
  WAD,
  liquidationIncentiveFactor,
  useLendIndexerMarket,
} from 'modules/lend';
import { FormatToken } from 'shared/formatters';

import { formatWadPercent, LEND_DATA_UNAVAILABLE } from '../utils/format';
import { RiskGroup } from './risk-group';

import type { LendMarketSnapshot } from 'modules/lend';

type LiquidationsProps = { snapshot: LendMarketSnapshot };

/** when a loan of the market is liquidated and what the market has lost */
export const Liquidations = ({ snapshot }: LiquidationsProps) => {
  const { lltv, id: marketSlug, loanSymbol, loanDecimals } = snapshot.market;
  const { data: indexerMarket, isPending } = useLendIndexerMarket(marketSlug);
  // an indexer that does not track the bad debt has no row for it
  const hasBadDebtRow =
    !indexerMarket || indexerMarket.realizedBadDebt !== undefined;

  return (
    <RiskGroup title="Liquidations" dataTestId="lend-risks-liquidations">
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
    </RiskGroup>
  );
};
