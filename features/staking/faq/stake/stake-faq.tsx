import { useMemo } from 'react';

import { isSupportedL2StakingChain } from 'consts/chains';
import { useDappStatus } from 'modules/web3';

import { FaqDrawer } from '../faq-drawer';
import { LIDO_RISKS, LIDO_RISKS_LEGACY_ANCHORS } from '../shared-entries';
import type { FaqEntry } from '../types';

import { directStakingEntry } from './direct-staking-entry';
import {
  HOW_DOES_LIDO_WORK,
  LIDO_APR,
  LIDO_FEE,
  SECURITY_MEASURES,
  WHAT_IS_LIDO,
} from './protocol-entries';
import {
  HOW_TO_GET_STETH,
  HOW_TO_UNSTAKE,
  HOW_TO_USE_STETH,
  STETH_COVER,
  WHAT_IS_STETH,
} from './steth-entries';

/** the staking FAQ; direct staking shows while an L2 staking chain is picked */
export const StakeFaq = () => {
  const { chainId } = useDappStatus();
  const isL2Staking = isSupportedL2StakingChain(chainId);

  const entries = useMemo(
    (): FaqEntry[] => [
      WHAT_IS_LIDO,
      HOW_DOES_LIDO_WORK,
      ...(isL2Staking ? [directStakingEntry(chainId)] : []),
      SECURITY_MEASURES,
      LIDO_RISKS,
      LIDO_APR,
      LIDO_FEE,
      WHAT_IS_STETH,
      HOW_TO_GET_STETH,
      HOW_TO_USE_STETH,
      STETH_COVER,
      HOW_TO_UNSTAKE,
    ],
    [chainId, isL2Staking],
  );

  return (
    <FaqDrawer entries={entries} legacyAnchors={LIDO_RISKS_LEGACY_ANCHORS} />
  );
};
