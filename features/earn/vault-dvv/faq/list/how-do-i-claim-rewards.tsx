import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const HowDoIClaimRewards: FC = () => {
  return (
    <FaqItem id="how-do-i-claim-rewards" title="How do I claim my rewards?">
      <Body>
        You need to claim SSV and Obol rewards via the Claim button in the Lido
        DVV UI, which will lead you to SSV and Obol UIs or directly on{' '}
        <TextLink size="inherit" href="https://www.ssvrewards.com">
          SSV UI
        </TextLink>{' '}
        or{' '}
        <TextLink size="inherit" href="https://obol.org/incentives">
          Obol UI
        </TextLink>
        . Mellow rewards based on points accrued will be claimable in the
        future.
      </Body>
    </FaqItem>
  );
};
