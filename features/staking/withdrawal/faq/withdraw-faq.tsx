import { FaqDrawer, FaqList } from 'shared/faq';

import { LIDO_RISKS_LEGACY_ANCHORS, LidoRisksFaq } from '../../faq';
import {
  ExitOptionsFaq,
  HowToSwapFaq,
  RewardsAfterWithdrawalFaq,
  SwapAssetsFaq,
  WhatAreWithdrawalsFaq,
  WithdrawalFeeFaq,
  WithdrawalVsSwapFaq,
} from './exit-entries';
import { WITHDRAW_FAQ_ID } from './ids';
import {
  BunkerAfterRequestFaq,
  BunkerModeFaq,
  BunkerModeScenariosFaq,
  TurboModeFaq,
  WhatIsSlashingFaq,
} from './mode-entries';
import { AddNftFaq, LidoNftFaq, NftNotUpdatedFaq } from './nft-entries';
import {
  ClaimableAmountDifferenceFaq,
  HowToWithdrawFaq,
  HowWithdrawalsWorkFaq,
  RequestLimitsFaq,
  StethToEthFaq,
  WaitingTimeChangedFaq,
  WhyStethAmountFaq,
  WithdrawalTimeFactorsFaq,
  WithdrawalTimeFaq,
  WstethToEthFaq,
} from './process-entries';

const LEGACY_ANCHORS = {
  ...LIDO_RISKS_LEGACY_ANCHORS,
  whatAreMyOptions: WITHDRAW_FAQ_ID.exitOptions,
  whatIsTheDifference: WITHDRAW_FAQ_ID.withdrawalVsSwap,
  whichAssets: WITHDRAW_FAQ_ID.swapAssets,
  howDoISwap: WITHDRAW_FAQ_ID.howToSwap,
  withdrawalsPeriod: WITHDRAW_FAQ_ID.withdrawalTimeFactors,
  amountDifferentFromRequested: WITHDRAW_FAQ_ID.claimableAmountDifference,
  whatIsTurboMode: WITHDRAW_FAQ_ID.turboMode,
  whatIsBunkerMode: WITHDRAW_FAQ_ID.bunkerMode,
  bunkerModeScenarios: WITHDRAW_FAQ_ID.bunkerModeScenarios,
};

/** the withdrawal request FAQ */
export const WithdrawFaq = () => (
  <FaqDrawer legacyAnchors={LEGACY_ANCHORS}>
    <FaqList>
      <LidoRisksFaq />
      <WhatAreWithdrawalsFaq />
      <ExitOptionsFaq />
      <WithdrawalVsSwapFaq />
      <SwapAssetsFaq />
      <HowWithdrawalsWorkFaq />
      <HowToWithdrawFaq />
      <HowToSwapFaq />
      <StethToEthFaq />
      <WstethToEthFaq />
      <WhyStethAmountFaq />
      <WithdrawalTimeFaq />
      <WithdrawalTimeFactorsFaq />
      <RewardsAfterWithdrawalFaq />
      <WithdrawalFeeFaq />
      <WaitingTimeChangedFaq />
      <ClaimableAmountDifferenceFaq />
      <TurboModeFaq />
      <BunkerModeFaq />
      <BunkerModeScenariosFaq />
      <WhatIsSlashingFaq />
      <BunkerAfterRequestFaq />
      <RequestLimitsFaq />
      <LidoNftFaq />
      <AddNftFaq />
      <NftNotUpdatedFaq />
    </FaqList>
  </FaqDrawer>
);
