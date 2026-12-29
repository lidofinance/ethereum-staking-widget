import { IconArrowRight, SmallCard, TokenIcon } from '@lidofinance/lido-app-ui';

import { STAKE_PATH } from '../routing';
import { useStakeFeatureState } from '../utils';

import { PairLogo, PairOverlapIcon } from './styles';

export const WrapLinkCard = () => {
  // the page stays reachable by URL; the way to it goes while it is off
  if (useStakeFeatureState('wrap').isDisabled) return null;
  return (
    <SmallCard
      href={STAKE_PATH.wrap}
      logo={
        <PairLogo aria-hidden="true">
          <TokenIcon token="wstETH" width={16} height={16} />
          <PairOverlapIcon token="stETH" width={16} height={16} />
        </PairLogo>
      }
      icon={<IconArrowRight />}
      title="Convert stETH/wstETH"
      description="Stable-balance stETH wrapper for DeFi"
      fill
      dataTestId={{ root: 'wrapLinkCard' }}
    />
  );
};
