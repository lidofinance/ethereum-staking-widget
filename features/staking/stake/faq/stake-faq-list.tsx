import { FaqList } from 'shared/faq';

import { LidoRisksFaq } from '../../faq';
import { DirectStakingFaq } from './direct-staking-entry';
import {
  HowDoesLidoWorkFaq,
  LidoAprFaq,
  LidoFeeFaq,
  SecurityMeasuresFaq,
  WhatIsLidoFaq,
} from './protocol-entries';
import {
  HowToGetStethFaq,
  HowToUnstakeFaq,
  HowToUseStethFaq,
  StethCoverFaq,
  WhatIsStethFaq,
} from './steth-entries';

import type { ComponentProps } from 'react';

type StakeFaqListProps = {
  /** set while an L2 staking chain is picked */
  directStaking?: ComponentProps<typeof DirectStakingFaq>;
  totalFeePct?: ComponentProps<typeof LidoFeeFaq>['totalFeePct'];
  supportedChainIds?: ComponentProps<
    typeof HowToUnstakeFaq
  >['supportedChainIds'];
};

/** the staking questions, in order */
export const StakeFaqList = ({
  directStaking,
  totalFeePct,
  supportedChainIds,
}: StakeFaqListProps) => (
  <FaqList>
    <WhatIsLidoFaq />
    <HowDoesLidoWorkFaq />
    {directStaking && <DirectStakingFaq {...directStaking} />}
    <SecurityMeasuresFaq />
    <LidoRisksFaq />
    <LidoAprFaq />
    <LidoFeeFaq totalFeePct={totalFeePct} />
    <WhatIsStethFaq />
    <HowToGetStethFaq />
    <HowToUseStethFaq />
    <StethCoverFaq />
    <HowToUnstakeFaq supportedChainIds={supportedChainIds} />
  </FaqList>
);
