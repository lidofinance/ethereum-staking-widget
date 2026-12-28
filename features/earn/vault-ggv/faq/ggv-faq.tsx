import { FC } from 'react';

import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';
import { FaqList } from 'shared/faq';

import {
  WhatIsLidoGGV,
  WhatAreTheRisksOutlinedInTheVault,
  IsGGVAudited,
  DepositFee,
  WhatIsGGToken,
  WhatCanIDoWithGGToken,
  WhyDidINotSeeAnyRewards,
  HowLongShouldIStay,
  HowDoesWithdrawalWork,
  HowLongToWithdraw,
  IsThereAFeeForWithdrawal,
  WhoIsCurator,
} from './list';

export const GGVFaq: FC = () => {
  return (
    <FaqList
      defaultOpenId="what-is-lido-ggv"
      dataTestId={EARN_FAQ_TEST_IDS.list}
    >
      <WhatIsLidoGGV />
      <DepositFee />
      <WhatAreTheRisksOutlinedInTheVault />
      <IsGGVAudited />
      <WhoIsCurator />
      <WhatIsGGToken />
      <WhatCanIDoWithGGToken />
      <WhyDidINotSeeAnyRewards />
      <HowLongShouldIStay />
      <HowDoesWithdrawalWork />
      <HowLongToWithdraw />
      <IsThereAFeeForWithdrawal />
    </FaqList>
  );
};

export { RISKS_FAQ_ID } from './list';
