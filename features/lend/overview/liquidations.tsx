import {
  BodyLarge,
  Card,
  DataListRow,
  H2,
  Stack,
} from '@lidofinance/lido-app-ui';

import { liquidationIncentiveFactor, WAD } from 'modules/lend/math';
import type { MarketSnapshot } from 'modules/lend/reads';

import { wadPercent } from '../display';

export const Liquidations = ({ snapshot }: { snapshot: MarketSnapshot }) => {
  const { lltv } = snapshot.market;
  return (
    <Stack as="section" gap={20}>
      <H2>Risks</H2>
      <Card gap={16}>
        <BodyLarge weight="semibold">Liquidations</BodyLarge>
        <Stack gap={12}>
          <DataListRow label="Max LTV" value={wadPercent(snapshot.maxLtv)} />
          <DataListRow
            label="Liquidation Loan-To-Value (LLTV)"
            value={wadPercent(lltv)}
          />
          <DataListRow
            label="Liquidation penalty"
            value={wadPercent(liquidationIncentiveFactor(lltv) - WAD, true)}
          />
        </Stack>
      </Card>
    </Stack>
  );
};
