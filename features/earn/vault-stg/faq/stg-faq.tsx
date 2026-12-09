import { FC } from 'react';

import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';
import { FaqList } from 'shared/faq';

import {
  WhatAreMellowPoints,
  WhatIsLidoStrategy,
  WhatFeesAreApplied,
  RisksOfDepositing,
  WhoIsCurator,
  CanICancelMyDeposit,
  WhatIsStrethToken,
  WhatCanIDoWithStreth,
  HowDoesWithdrawalWork,
  HowLongToWithdraw,
  WhyReceiveWstethOnWithdrawal,
  CanITransformWstethToEth,
  IsThereAFee,
  PendingRequestRewards,
  HowManyWithdrawalRequests,
  CanICancelMyWithdrawalRequest,
  HowDoIClaimMyRewards,
} from './list';

export const STGFaq: FC = () => {
  return (
    <FaqList
      defaultOpenId="what-is-lido-strategy"
      dataTestId={EARN_FAQ_TEST_IDS.list}
    >
      <WhatIsLidoStrategy />
      <WhatAreMellowPoints />
      <WhatFeesAreApplied />
      <RisksOfDepositing />
      <WhoIsCurator />
      <CanICancelMyDeposit />
      <WhatIsStrethToken />
      <WhatCanIDoWithStreth />
      <HowDoesWithdrawalWork />
      <HowLongToWithdraw />
      <WhyReceiveWstethOnWithdrawal />
      <CanITransformWstethToEth />
      <IsThereAFee />
      <PendingRequestRewards />
      <HowManyWithdrawalRequests />
      <CanICancelMyWithdrawalRequest />
      <HowDoIClaimMyRewards />
    </FaqList>
  );
};

export { RISKS_FAQ_ID } from './list';
