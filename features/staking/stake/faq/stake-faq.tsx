import { useConfig } from 'config';
import { isSupportedL2StakingChain, type CHAIN_ID } from 'consts/chains';
import { useDappStatus } from 'modules/web3';
import { FaqDrawer } from 'shared/faq';
import { useProtocolFee } from 'shared/hooks/use-protocol-fee';

import { LIDO_RISKS_LEGACY_ANCHORS } from '../../faq';
import { StakeFaqList } from './stake-faq-list';

/** the staking FAQ; direct staking shows while an L2 staking chain is picked */
export const StakeFaq = () => {
  const { chainId, supportedChainIds } = useDappStatus();
  const l2Stake = useConfig().externalConfig.products.stake.staking.l2;
  const { data: protocolFee } = useProtocolFee();

  const directStaking = isSupportedL2StakingChain(chainId)
    ? {
        chainId,
        liquidityTarget: (
          l2Stake.perChain[chainId as CHAIN_ID] ?? l2Stake.common
        ).liquidityTarget,
      }
    : undefined;

  return (
    <FaqDrawer legacyAnchors={LIDO_RISKS_LEGACY_ANCHORS}>
      <StakeFaqList
        directStaking={directStaking}
        totalFeePct={protocolFee?.totalFeeString}
        supportedChainIds={supportedChainIds}
      />
    </FaqDrawer>
  );
};
