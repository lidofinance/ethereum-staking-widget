import { FC } from 'react';
import { VaultFaqList } from 'features/earn/shared/faq';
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
    <VaultFaqList>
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
    </VaultFaqList>
  );
};
