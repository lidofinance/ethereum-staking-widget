import { Stack } from '@lidofinance/lido-app-ui';

import { FaqLink } from 'shared/faq';
import { ETH_DEPOSIT_PATH } from 'features/earn/consts';

import { FAQ_IDS } from '../../faq/ids';

export const EthVaultApyHint = () => {
  return (
    <Stack gap={16}>
      <span>
        14-day average APY after{' '}
        <FaqLink pagePath={ETH_DEPOSIT_PATH} entry={FAQ_IDS.fees}>
          fees
        </FaqLink>
      </span>
      <span>
        APY is the annual percentage yield, denominated in ETH, including
        compounding and any current incentive rewards. Rates are not guaranteed
        and may change over time.
      </span>
      <span>
        Learn more in{' '}
        <FaqLink pagePath={ETH_DEPOSIT_PATH} entry={FAQ_IDS.apy}>
          EarnETH FAQ
        </FaqLink>
      </span>
    </Stack>
  );
};
