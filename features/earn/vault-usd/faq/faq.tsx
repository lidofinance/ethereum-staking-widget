import { FC } from 'react';

import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';
import { FaqList } from 'shared/faq';

import {
  WhatIsEarnUsd,
  WhatIsApyForEarnUsd,
  WhatFeesAreApplied,
  RisksOfDepositing,
  WhoIsCurator,
  HowDoesDepositWork,
  WhatIsEarnUsdToken,
  WhatCanIDoWithEarnUsd,
  HowDoesWithdrawalWork,
  HowLongToWithdraw,
  WhyReceiveUsdcOnWithdrawal,
  IsThereAFee,
  PendingWithdrawalRewards,
  HowManyWithdrawalRequests,
  CanICancelMyWithdrawalRequest,
  HowDoIClaimMyRewards,
  HowAreDepositsProtected,
} from './list';
import { FAQ_IDS } from './ids';

export const EarnUsdFaq: FC = () => {
  return (
    <FaqList defaultOpenId={FAQ_IDS.whatIs} dataTestId={EARN_FAQ_TEST_IDS.list}>
      <WhatIsEarnUsd />
      <WhatIsApyForEarnUsd />
      <WhatFeesAreApplied />
      <RisksOfDepositing />
      <WhoIsCurator />
      <HowDoesDepositWork />
      <WhatIsEarnUsdToken />
      <WhatCanIDoWithEarnUsd />
      <HowDoesWithdrawalWork />
      <HowLongToWithdraw />
      <WhyReceiveUsdcOnWithdrawal />
      <IsThereAFee />
      <PendingWithdrawalRewards />
      <HowManyWithdrawalRequests />
      <CanICancelMyWithdrawalRequest />
      <HowDoIClaimMyRewards />
      <HowAreDepositsProtected />
    </FaqList>
  );
};
