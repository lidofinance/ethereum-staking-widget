import { BodyLarge, H2, Stack } from '@lidofinance/lido-app-ui';

import { STAKE_PATH } from '../routing';
import { BackLink } from '../utils';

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

export const Rewards = () => (
  <Stack gap={24}>
    <BackLink href={STAKE_PATH.stake}>Back to stake</BackLink>
    <Stack gap={8} align="center">
      <H2 as="h1" color="default">
        Rewards history
      </H2>
      <BodyLarge color="secondary">
        Only available on Ethereum mainnet
      </BodyLarge>
    </Stack>
    <RewardsProvider>
      <RewardsContent />
    </RewardsProvider>
  </Stack>
);
