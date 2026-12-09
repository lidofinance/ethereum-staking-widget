import { DAPP_CHAIN_TYPE, useDappStatus } from 'modules/web3';
import { FaqDrawer, FaqList } from 'shared/faq';

import { LIDO_RISKS_LEGACY_ANCHORS, LidoRisksFaq } from '../../faq';
import {
  ClaimRewardsFaq,
  HowToGetWstethFaq,
  HowToUnwrapFaq,
  HowToUseWstethFaq,
  StakingRewardsFaq,
  UnwrapBeforeWithdrawalFaq,
  WhatIsWstethFaq,
} from './ethereum-entries';
import { L2WrapFaqItems, OPTIMISM_FAQ, UNICHAIN_FAQ } from './l2-entries';

const L2_FAQ_BY_CHAIN_TYPE: Partial<
  Record<DAPP_CHAIN_TYPE, typeof OPTIMISM_FAQ>
> = {
  [DAPP_CHAIN_TYPE.Optimism]: OPTIMISM_FAQ,
  [DAPP_CHAIN_TYPE.Unichain]: UNICHAIN_FAQ,
};

/** the wrap FAQ of the picked token's chain; Ethereum's for chains without one */
export const WrapFaq = () => {
  const { chainType, chainId } = useDappStatus();
  const l2 = L2_FAQ_BY_CHAIN_TYPE[chainType];

  return (
    <FaqDrawer legacyAnchors={LIDO_RISKS_LEGACY_ANCHORS}>
      <FaqList>
        {l2 ? (
          <L2WrapFaqItems {...l2} chainId={chainId} />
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
    </FaqDrawer>
  );
};
