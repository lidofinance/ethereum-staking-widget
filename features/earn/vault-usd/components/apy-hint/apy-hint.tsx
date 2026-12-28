import { Stack } from '@lidofinance/lido-app-ui';

import { FaqLink } from 'shared/faq';
import { USD_DEPOSIT_PATH } from 'features/earn/consts';

import { FAQ_IDS } from '../../faq/ids';

export const UsdVaultApyHint = () => {
  return (
    <Stack gap={16}>
      <span>
        14-day average APY after{' '}
        <FaqLink pagePath={USD_DEPOSIT_PATH} entry={FAQ_IDS.fees}>
          fees
        </FaqLink>
      </span>
      <span>
        APY is the annual percentage yield including compounding. APY includes
        compounding and any current incentive rewards. Rates are not guaranteed
        and may change over time.
      </span>
      <span>
        Learn more in{' '}
        <FaqLink pagePath={USD_DEPOSIT_PATH} entry={FAQ_IDS.apy}>
          EarnUSD FAQ
        </FaqLink>
      </span>
    </Stack>
  );
};
