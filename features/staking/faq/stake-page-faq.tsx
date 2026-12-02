import { STAKE_PATH, useStakePath } from '../routing';

import { StakeFaq } from './stake/stake-faq';
import { WithdrawFaq } from './withdraw/withdraw-faq';
import { WrapFaq } from './wrap/wrap-faq';

/** the FAQ of the open /stake page, if it has one */
export const StakePageFaq = () => {
  const path = useStakePath();
  // a new path fails to compile until it is listed
  switch (path) {
    case STAKE_PATH.stake:
      return <StakeFaq />;
    case STAKE_PATH.withdraw:
      return <WithdrawFaq />;
    case STAKE_PATH.wrap:
      return <WrapFaq />;
    case STAKE_PATH.rewards:
      return null;
  }
};
