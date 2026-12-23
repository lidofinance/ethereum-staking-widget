import {
  BodyLarge,
  Card,
  DataListRow,
  H2,
  Stack,
} from '@lidofinance/lido-app-ui';

import { WAD, liquidationIncentiveFactor } from 'modules/lend';

import { formatWadPercent } from '../utils/format';

import lendStyles from '../lend.module.css';

import type { LendMarketSnapshot } from 'modules/lend';

type LiquidationsProps = { snapshot: LendMarketSnapshot };

export const Liquidations = ({ snapshot }: LiquidationsProps) => {
  const { lltv } = snapshot.market;

  return (
    <Stack as="section" gap={20}>
      <H2 className={lendStyles.sectionTitle}>Risks</H2>
      <Card gap={16}>
        <BodyLarge weight="semibold">Liquidations</BodyLarge>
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
      </Card>
    </Stack>
  );
};
