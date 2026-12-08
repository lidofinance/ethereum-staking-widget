import { FC } from 'react';
import { VaultFaqList } from 'features/earn/shared/faq';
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
    <VaultFaqList>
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
    </VaultFaqList>
  );
};
