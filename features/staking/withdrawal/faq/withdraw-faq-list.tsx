import { FaqList } from 'shared/faq';

import { LidoRisksFaq } from '../../faq';
import {
  ExitOptionsFaq,
  HowToSwapFaq,
  RewardsAfterWithdrawalFaq,
  SwapAssetsFaq,
  WhatAreWithdrawalsFaq,
  WithdrawalFeeFaq,
  WithdrawalVsSwapFaq,
} from './exit-entries';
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

import type { ComponentProps } from 'react';

type WithdrawFaqListProps = {
  requestLimits?: ComponentProps<typeof RequestLimitsFaq>['limits'];
};

/** the withdrawal request questions, in order */
export const WithdrawFaqList = ({ requestLimits }: WithdrawFaqListProps) => (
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
    <RequestLimitsFaq limits={requestLimits} />
    <LidoNftFaq />
    <AddNftFaq />
    <NftNotUpdatedFaq />
  </FaqList>
);
