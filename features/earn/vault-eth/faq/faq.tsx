import { FC } from 'react';

import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';
import { FaqList } from 'shared/faq';

import {
  WhatIsEarnEth,
  WhatIsApyForEarnEth,
  WhatFeesAreApplied,
  RisksOfDepositing,
  WhoIsCurator,
  HowDoesDepositWork,
  WhatIsEarnEthToken,
  WhatCanIDoWithEarnEth,
  HowDoesWithdrawalWork,
  HowLongToWithdraw,
  WhyReceiveWstethOnWithdrawal,
  IsThereAFee,
  PendingWithdrawalRewards,
  HowManyWithdrawalRequests,
  CanICancelMyWithdrawalRequest,
  HowDoIClaimMyRewards,
  HowAreDepositsProtected,
} from './list';
import { FAQ_IDS } from './ids';

export const EarnEthFaq: FC = () => {
  return (
    <FaqList defaultOpenId={FAQ_IDS.whatIs} dataTestId={EARN_FAQ_TEST_IDS.list}>
      <WhatIsEarnEth />
      <WhatIsApyForEarnEth />
      <WhatFeesAreApplied />
      <RisksOfDepositing />
      <WhoIsCurator />
      <HowDoesDepositWork />
      <WhatIsEarnEthToken />
      <WhatCanIDoWithEarnEth />
      <HowDoesWithdrawalWork />
      <HowLongToWithdraw />
      <WhyReceiveWstethOnWithdrawal />
      <IsThereAFee />
      <PendingWithdrawalRewards />
      <HowManyWithdrawalRequests />
      <CanICancelMyWithdrawalRequest />
      <HowDoIClaimMyRewards />
      <HowAreDepositsProtected />
    </FaqList>
  );
};
