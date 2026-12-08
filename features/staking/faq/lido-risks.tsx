import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

import { FaqList } from './styles';
import { FaqItem } from './faq-item';

export const AUDITS_URL =
  'https://github.com/lidofinance/audits#lido-protocol-audits';
export const TERMS_URL = `${config.rootOrigin}/terms-of-use`;

const LIDO_RISKS_ID = 'lido-risks';

export const LidoRisksFaq = () => (
  <FaqItem
    id={LIDO_RISKS_ID}
    title="What are the risks of engaging with the Lido protocol?"
  >
    <Stack gap={12}>
      <Body>
        There exist a number of potential risks when staking using the Lido
        protocol. Some of these risks include:
      </Body>
      <FaqList>
        <Body as="li">
          <Body as="span" weight="semibold">
            Smart contract security.
          </Body>{' '}
          There is an inherent risk that Lido Protocol could contain a smart
          contract vulnerability or bug. The Lido code is open-sourced, audited
          and covered by an extensive{' '}
          <TextLink
            size="inherit"
            href="https://immunefi.com/bounty/lido/"
            data-matomo={
              MATOMO_CLICK_EVENTS_TYPES.faqRisksOfStakingImmunefiBugBounty
            }
          >
            Immunefi bug bounty program
          </TextLink>{' '}
          to minimise this risk. To mitigate smart contract risks, all of the
          core Lido contracts are audited. Audit reports can be found{' '}
          <TextLink
            size="inherit"
            href={AUDITS_URL}
            data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqRisksOfStakingReports}
          >
            here
          </TextLink>
          .
        </Body>
        <Body as="li">
          <Body as="span" weight="semibold">
            Slashing risk.
          </Body>{' '}
          Validators risk staking penalties, with up to 100% of staked funds at
          risk if validators fail. To minimise this risk, Lido stakes across
          multiple professional and reputable node operators with heterogeneous
          setups, with additional mitigation in the form of self-coverage.
        </Body>
        <Body as="li">
          <Body as="span" weight="semibold">
            stToken price risk.
          </Body>{' '}
          Users risk an exchange price of stTokens which is lower than inherent
          value due to withdrawal restrictions on Lido protocol, making
          arbitrage and risk-free market-making impossible.
        </Body>
      </FaqList>
      <Body>
        For further information and details about these and other potential
        risks, please read carefully the{' '}
        <TextLink size="inherit" href={TERMS_URL}>
          Terms of Use
        </TextLink>
        .
      </Body>
      <Body>
        Always conduct your own research and consult your own professional
        advisors to understand all potential risks before participating.
      </Body>
    </Stack>
  </FaqItem>
);

// every FAQ had this entry under the same old anchor
export const LIDO_RISKS_LEGACY_ANCHORS = { lidoEngagingRisks: LIDO_RISKS_ID };
