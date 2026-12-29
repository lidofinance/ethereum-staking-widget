import { IconArrowRight, SmallCard } from '@lidofinance/lido-app-ui';

import { STAKE_PATH } from '../routing';
import { useStakeFeatureState } from '../utils';

export const RewardsLinkCard = () => {
  // the page stays reachable by URL; the way to it goes while it is off
  if (useStakeFeatureState('rewards').isDisabled) return null;
  return (
    <SmallCard
      href={STAKE_PATH.rewards}
      icon={<IconArrowRight />}
      title="Reward History"
      description="Track your Ethereum staking rewards"
      fill
      dataTestId={{ root: 'rewardsLinkCard' }}
    />
  );
};
