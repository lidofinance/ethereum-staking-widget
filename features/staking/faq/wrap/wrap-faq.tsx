import { DAPP_CHAIN_TYPE, useDappStatus } from 'modules/web3';

import { FaqDrawer } from '../faq-drawer';
import { LIDO_RISKS, LIDO_RISKS_LEGACY_ANCHORS } from '../shared-entries';
import type { FaqEntry } from '../types';

import {
  CLAIM_REWARDS,
  HOW_TO_GET_WSTETH,
  HOW_TO_UNWRAP,
  HOW_TO_USE_WSTETH,
  STAKING_REWARDS,
  UNWRAP_BEFORE_WITHDRAWAL,
  WHAT_IS_WSTETH,
} from './ethereum-entries';
import { OPTIMISM_FAQ, UNICHAIN_FAQ, l2WrapFaqEntries } from './l2-entries';

const ETHEREUM_ENTRIES: FaqEntry[] = [
  LIDO_RISKS,
  WHAT_IS_WSTETH,
  HOW_TO_GET_WSTETH,
  HOW_TO_USE_WSTETH,
  STAKING_REWARDS,
  CLAIM_REWARDS,
  HOW_TO_UNWRAP,
  UNWRAP_BEFORE_WITHDRAWAL,
];

const ENTRIES_BY_CHAIN_TYPE: Partial<Record<DAPP_CHAIN_TYPE, FaqEntry[]>> = {
  [DAPP_CHAIN_TYPE.Optimism]: l2WrapFaqEntries(OPTIMISM_FAQ),
  [DAPP_CHAIN_TYPE.Unichain]: l2WrapFaqEntries(UNICHAIN_FAQ),
};

/** the wrap FAQ of the picked token's chain; Ethereum's for chains without one */
export const WrapFaq = () => {
  const { chainType } = useDappStatus();
  const entries = ENTRIES_BY_CHAIN_TYPE[chainType] ?? ETHEREUM_ENTRIES;

  return (
    <FaqDrawer entries={entries} legacyAnchors={LIDO_RISKS_LEGACY_ANCHORS} />
  );
};
