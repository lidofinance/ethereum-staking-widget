import { DAPP_CHAIN_TYPE, useDappStatus } from 'modules/web3';
import { FaqDrawer } from 'shared/faq';

import { LIDO_RISKS_LEGACY_ANCHORS } from '../../faq';
import { OPTIMISM_FAQ, UNICHAIN_FAQ } from './l2-entries';
import { WrapFaqList } from './wrap-faq-list';

const L2_FAQ_BY_CHAIN_TYPE: Partial<
  Record<DAPP_CHAIN_TYPE, typeof OPTIMISM_FAQ>
> = {
  [DAPP_CHAIN_TYPE.Optimism]: OPTIMISM_FAQ,
  [DAPP_CHAIN_TYPE.Unichain]: UNICHAIN_FAQ,
};

/** the wrap FAQ of the picked token's chain; Ethereum's for chains without one */
export const WrapFaq = () => {
  const { chainType, chainId } = useDappStatus();
  const l2Faq = L2_FAQ_BY_CHAIN_TYPE[chainType];

  return (
    <FaqDrawer legacyAnchors={LIDO_RISKS_LEGACY_ANCHORS}>
      <WrapFaqList l2={l2Faq && { ...l2Faq, chainId }} />
    </FaqDrawer>
  );
};
