import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

import { FaqItem, FaqList } from '../../faq';

import { WITHDRAW_FAQ_ID } from './ids';

export const TurboModeFaq = () => (
  <FaqItem id={WITHDRAW_FAQ_ID.turboMode} title="What is Turbo mode?">
    <Body>
      Turbo mode is a default mode used unless an emergency event affects the
      Ethereum network. In Turbo Mode, withdrawal requests are fulfilled
      quickly, using all available ETH from user deposits and rewards.
    </Body>
  </FaqItem>
);

export const BunkerModeFaq = () => (
  <FaqItem id={WITHDRAW_FAQ_ID.bunkerMode} title="What is Bunker mode?">
    <Stack gap={12}>
      <Body>
        Bunker mode is an emergency mode that activates under three worst-case
        conditions (when penalties are large enough to significantly impact the
        protocol’s rewards).
      </Body>
      <Body>
        Importantly, Bunker mode allows for orderly withdrawals to be still
        processed, albeit more slowly, during chaotic tail-risk scenarios (e.g.
        mass slashings or a significant portion of validators going offline).
      </Body>
    </Stack>
  </FaqItem>
);

export const BunkerModeScenariosFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.bunkerModeScenarios}
    title="What scenarios can cause Bunker mode?"
  >
    <Stack gap={12}>
      <Body>
        Bunker mode is triggered under three conditions when the penalties might
        be big enough to have a significant impact on the protocol’s rewards:
      </Body>
      <FaqList as="ol">
        <Body as="li">Mass slashing.</Body>
        <Body as="li">
          Penalties exceeding rewards in the current period between two Oracle
          reports.
        </Body>
        <Body as="li">
          Lower than expected Lido validators&apos; performance in the current
          period between two Oracle reports and penalties exceeding rewards at
          the end of&nbsp;it.
        </Body>
      </FaqList>
    </Stack>
  </FaqItem>
);

export const WhatIsSlashingFaq = () => (
  <FaqItem id="what-is-slashing" title="What is slashing?">
    <Stack gap={12}>
      <Body>
        Slashing is a penalty that affects validators for intentional or
        accidental misbehavior.
      </Body>
      <Body>
        Mass slashing event is when slashing penalties are big enough to have
        the impact on Protocol&apos;s rewards in the current frame or in the
        future, esp. midterm penalties.
      </Body>
      <Body>
        Slashing penalties are spread across stakers and may lower your total
        reward amount. For more information, check out{' '}
        <TextLink
          size="inherit"
          href={`${config.helpOrigin}/en/articles/5232780-what-are-staking-validator-penalties`}
          data-matomo={
            MATOMO_CLICK_EVENTS_TYPES.withdrawalWhatAreStakingPenaltiesFAQ
          }
        >
          What Are Staking/Validator Penalties
        </TextLink>
        .
      </Body>
    </Stack>
  </FaqItem>
);

export const BunkerAfterRequestFaq = () => (
  <FaqItem
    id="bunker-after-request"
    title="If Bunker mode happens when I’ve already submitted a withdrawal request, do I need to wait longer?"
  >
    <Body>
      Most often, the stETH/wstETH withdrawal period will be from
      1&#8209;5&nbsp;days. However, if any scenarios cause Bunker mode to
      happen, this could be extended.
    </Body>
  </FaqItem>
);
