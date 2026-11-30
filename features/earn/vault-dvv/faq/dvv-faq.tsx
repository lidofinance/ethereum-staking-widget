import { FC } from 'react';
import { VaultFaqList } from 'features/earn/shared/faq';
import {
  WhatIsLidoDVV,
  WhatIsAprForDVV,
  WhatAreMellowPoints,
  RisksOfDepositing,
  DepositFee,
  WhatIsDVstETH,
  WhatCanIDoWithDVstETH,
  HowDoesWithdrawalWork,
  WhyOnlyWstethOnWithdrawal,
  CanITransformWstethToEth,
  IsThereAFeeForWithdrawal,
  HowDoIClaimRewards,
  WhoIsCurator,
} from './list';

export const DVVFaq: FC = () => {
  return (
    <VaultFaqList>
      <WhatIsLidoDVV />
      <WhatIsAprForDVV />
      <WhatAreMellowPoints />
      <DepositFee />
      <RisksOfDepositing />
      <WhoIsCurator />
      <WhatIsDVstETH />
      <WhatCanIDoWithDVstETH />
      <HowDoesWithdrawalWork />
      <WhyOnlyWstethOnWithdrawal />
      <CanITransformWstethToEth />
      <IsThereAFeeForWithdrawal />
      <HowDoIClaimRewards />
    </VaultFaqList>
  );
};
