import { FC } from 'react';
import { FaqItem } from 'features/earn/shared/faq';

export const HowDoIClaimRewards: FC = () => {
  return (
    <FaqItem summary="How do I claim my rewards?">
      <p>
        Rewards are automatically included in your GG token balance and are
        realized upon withdrawal into a wstETH-related amount.
      </p>
    </FaqItem>
  );
};
