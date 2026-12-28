import { ErrorBoundary } from 'react-error-boundary';
import { Card, H2, Stack } from '@lidofinance/lido-app-ui';

import { GuardianCommittee } from './guardian-committee';
import { Liquidations } from './liquidations';
import { OracleAttributes } from './oracle-attributes';

import lendStyles from '../lend.module.css';

import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

type RisksProps = { marketId: LendMarketId; snapshot: LendMarketSnapshot };

/** the oracle, the liquidation terms and the guardians of the market */
export const Risks = ({ marketId, snapshot }: RisksProps) => (
  <Stack as="section" gap={16} data-testid="lend-risks">
    <H2 className={lendStyles.sectionTitle}>Risks</H2>
    <Card>
      <Stack gap={32}>
        {/* a group that fails to render leaves the other groups */}
        <ErrorBoundary fallback={null}>
          <OracleAttributes marketId={marketId} snapshot={snapshot} />
        </ErrorBoundary>
        <Liquidations snapshot={snapshot} />
        <ErrorBoundary fallback={null}>
          <GuardianCommittee marketId={marketId} chainId={snapshot.chainId} />
        </ErrorBoundary>
      </Stack>
    </Card>
  </Stack>
);
