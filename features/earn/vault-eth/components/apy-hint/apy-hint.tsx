import { FaqLink } from 'shared/faq';
import { ETH_DEPOSIT_PATH } from 'features/earn/consts';

import { FAQ_IDS } from '../../faq/ids';
import { Container, Section } from './styles';

export const EthVaultApyHint = () => {
  return (
    <Container>
      <Section>
        <span>
          14-day average APY after{' '}
          <FaqLink pagePath={ETH_DEPOSIT_PATH} entry={FAQ_IDS.fees}>
            fees
          </FaqLink>
        </span>
      </Section>
      <Section>
        APY is the annual percentage yield, denominated in ETH, including
        compounding and any current incentive rewards. Rates are not guaranteed
        and may change over time.
      </Section>

      <Section>
        <span>
          Learn more in{' '}
          <FaqLink pagePath={ETH_DEPOSIT_PATH} entry={FAQ_IDS.apy}>
            EarnETH FAQ
          </FaqLink>
        </span>
      </Section>
    </Container>
  );
};
