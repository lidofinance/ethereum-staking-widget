import { BodyLarge, H2, Stack } from '@lidofinance/lido-app-ui';

import { BackLink } from 'shared/components/back-link';

import { STAKE_PATH } from '../routing';
import { StakingPage } from '../staking-layout';
import { AprFootnote } from './apr-footnote';
import { AddressCard } from './address-card';
import { HistoryTable } from './history-table';
import { RewardsProvider, useRewards } from './rewards-context';
import { StatsCard } from './stats-card';

// the stats and the history show once there is an address to show them for
const RewardsContent = () => {
  const { address } = useRewards();
  return (
    <Stack gap={8}>
      <AddressCard />
      {address.address && (
        <>
          <StatsCard />
          <HistoryTable />
        </>
      )}
    </Stack>
  );
};

// the history table needs the width; its APR * refers to the footnote
export const RewardsPage = () => (
  <StakingPage title="Reward History" isWide>
    <Stack gap={24}>
      <BackLink href={STAKE_PATH.stake}>Back to stake</BackLink>
      <Stack gap={8} align="center">
        <H2 as="h1" color="default">
          Reward History
        </H2>
        <BodyLarge color="secondary">
          Only available on Ethereum mainnet
        </BodyLarge>
      </Stack>
      <RewardsProvider>
        <RewardsContent />
      </RewardsProvider>
    </Stack>
    <AprFootnote />
  </StakingPage>
);
