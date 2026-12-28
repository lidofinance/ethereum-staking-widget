import { FaqList } from 'shared/faq';

import { LidoRisksFaq } from '../../faq';
import {
  ClaimRewardsFaq,
  HowToGetWstethFaq,
  HowToUnwrapFaq,
  HowToUseWstethFaq,
  StakingRewardsFaq,
  UnwrapBeforeWithdrawalFaq,
  WhatIsWstethFaq,
} from './ethereum-entries';
import { L2WrapFaqItems } from './l2-entries';

import type { ComponentProps } from 'react';

type WrapFaqListProps = {
  /** the picked L2 with its own questions; Ethereum's show without it */
  l2?: ComponentProps<typeof L2WrapFaqItems>;
};

/** the wrap questions, in order */
export const WrapFaqList = ({ l2 }: WrapFaqListProps) => (
  <FaqList>
    {l2 ? (
      <L2WrapFaqItems {...l2} />
    ) : (
      <>
        <LidoRisksFaq />
        <WhatIsWstethFaq />
        <HowToGetWstethFaq />
        <HowToUseWstethFaq />
        <StakingRewardsFaq />
        <ClaimRewardsFaq />
        <HowToUnwrapFaq />
        <UnwrapBeforeWithdrawalFaq />
      </>
    )}
  </FaqList>
);
