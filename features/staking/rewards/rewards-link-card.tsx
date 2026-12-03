import { IconArrowRight, SmallCard } from '@lidofinance/lido-app-ui';

import { STAKE_PATH, useIsStakePageDisabled } from '../routing';

export const RewardsLinkCard = () => {
  if (useIsStakePageDisabled(STAKE_PATH.rewards)) return null;
  return (
    <SmallCard
      href={STAKE_PATH.rewards}
      icon={<IconArrowRight />}
      title="Reward history"
      description="Track your Ethereum staking rewards"
      fill
    />
  );
};
