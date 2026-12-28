import { FC } from 'react';

import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';
import { FaqList } from 'shared/faq';

import {
  WhatIsLidoDVV,
  WhatIsAprForDVV,
  WhatAreMellowPoints,
  RisksOfDepositing,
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
    <FaqList
      defaultOpenId="what-is-lido-dvv"
      dataTestId={EARN_FAQ_TEST_IDS.list}
    >
      <WhatIsLidoDVV />
      <WhatIsAprForDVV />
      <WhatAreMellowPoints />
      <RisksOfDepositing />
      <WhoIsCurator />
      <WhatIsDVstETH />
      <WhatCanIDoWithDVstETH />
      <HowDoesWithdrawalWork />
      <WhyOnlyWstethOnWithdrawal />
      <CanITransformWstethToEth />
      <IsThereAFeeForWithdrawal />
      <HowDoIClaimRewards />
    </FaqList>
  );
};

export { RISKS_FAQ_ID } from './list';
