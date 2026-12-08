import { FC } from 'react';
import { Link } from '@lidofinance/lido-ui';
import { FaqItem } from 'features/earn/shared/faq';

export const HowDoIClaimRewards: FC = () => {
  return (
    <FaqItem summary="How do I claim my rewards?">
      <p>
        You need to claim SSV and Obol rewards via the Claim button in the Lido
        DVV UI, which will lead you to SSV and Obol UIs or directly on{' '}
        <Link href="https://www.ssvrewards.com">SSV UI</Link> or{' '}
        <Link href="https://obol.org/incentives">Obol UI</Link>. Mellow rewards
        based on points accrued will be claimable in the future.
      </p>
    </FaqItem>
  );
};
