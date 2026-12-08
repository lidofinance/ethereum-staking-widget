import { isSupportedL2StakingChain } from 'consts/chains';
import { useDappStatus } from 'modules/web3';
import { FaqDrawer, FaqList } from 'shared/faq';

import { LIDO_RISKS_LEGACY_ANCHORS, LidoRisksFaq } from '../../faq';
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

/** the staking FAQ; direct staking shows while an L2 staking chain is picked */
export const StakeFaq = () => {
  const { chainId } = useDappStatus();

  return (
    <FaqDrawer legacyAnchors={LIDO_RISKS_LEGACY_ANCHORS}>
      <FaqList>
        <WhatIsLidoFaq />
        <HowDoesLidoWorkFaq />
        {isSupportedL2StakingChain(chainId) && (
          <DirectStakingFaq chainId={chainId} />
        )}
        <SecurityMeasuresFaq />
        <LidoRisksFaq />
        <LidoAprFaq />
        <LidoFeeFaq />
        <WhatIsStethFaq />
        <HowToGetStethFaq />
        <HowToUseStethFaq />
        <StethCoverFaq />
        <HowToUnstakeFaq />
      </FaqList>
    </FaqDrawer>
  );
};
