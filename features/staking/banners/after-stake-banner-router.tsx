import { defineBannerRouter } from 'shared/banners';

import {
  AfterStakeAmountBanner,
  type AfterStakeAmountBannerProps,
} from './amount';
import { EarnUpToBanner } from './earn-up-to';

export type AfterStakeBannerProps = AfterStakeAmountBannerProps;

/** the stake success modal's one banner: the large-staker offer over EarnETH */
export const AfterStakeBannerRouter = defineBannerRouter<AfterStakeBannerProps>(
  'AfterStakeBannerRouter',
  [AfterStakeAmountBanner, EarnUpToBanner],
);
