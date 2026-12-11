import { FaqDrawer } from 'shared/faq';

import { LIDO_RISKS_LEGACY_ANCHORS } from '../../faq';
import { useRequestLimits } from '../withdrawal-request/use-request-limits';
import { WITHDRAW_FAQ_ID } from './ids';
import { WithdrawFaqList } from './withdraw-faq-list';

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
export const WithdrawFaq = () => {
  const { data: requestLimits } = useRequestLimits();

  return (
    <FaqDrawer legacyAnchors={LEGACY_ANCHORS}>
      <WithdrawFaqList requestLimits={requestLimits} />
    </FaqDrawer>
  );
};
