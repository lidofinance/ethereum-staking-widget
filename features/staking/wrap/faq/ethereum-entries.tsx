import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { CHAINS } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { lidoEcosystemPath } from 'utils/lido-ecosystem-path';

import { STAKE_PATH } from '../../routing';
import { FaqItem } from '../../faq';

import { WRAP_FAQ_ID } from './ids';

export const WhatIsWstethFaq = () => (
  <FaqItem id={WRAP_FAQ_ID.whatIsWsteth} title="What is wstETH?">
    <Body>
      wstETH (wrapped stETH) is a non-rebasing version of stETH, wstETH&apos;s
      price denominated in stETH changes instead. The wstETH balance can only be
      changed upon transfers, minting, and burning. At any given time, anyone
      holding wstETH can convert any amount of it to stETH at a fixed rate, and
      vice versa. Normally, the rate gets updated once a day, when stETH
      undergoes a rebase.
    </Body>
  </FaqItem>
);

export const HowToGetWstethFaq = () => (
  <FaqItem id={WRAP_FAQ_ID.howToGetWsteth} title="How can I get wstETH?">
    <Body>
      You can wrap your stETH or ETH tokens using{' '}
      <TextLink
        size="inherit"
        href={STAKE_PATH.wrap}
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethWrapLink}
      >
        Wrap &amp; Unwrap staking widget
      </TextLink>{' '}
      or{' '}
      <TextLink
        size="inherit"
        href={lidoEcosystemPath({ tokens: ['wstETH'], categories: ['Get'] })}
        data-matomo={
          MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethIntegrationsLink
        }
      >
        DEX Lido integrations
      </TextLink>
      .
    </Body>
  </FaqItem>
);

export const HowToUseWstethFaq = () => (
  <FaqItem id={WRAP_FAQ_ID.howToUseWsteth} title="How can I use wstETH?">
    <Body>
      wstETH is useful across{' '}
      <TextLink
        size="inherit"
        href={lidoEcosystemPath({
          chainIds: [CHAINS.Arbitrum, CHAINS.Optimism],
        })}
        data-matomo={
          MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUseWstethLidoMultichain
        }
      >
        Lido Multichain
      </TextLink>{' '}
      and other{' '}
      <TextLink
        size="inherit"
        href={lidoEcosystemPath({ tokens: ['wstETH'] })}
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUseWstethDefiProtocols}
      >
        DeFi protocols
      </TextLink>
      , which are based on constant balance tokens.
    </Body>
  </FaqItem>
);

export const StakingRewardsFaq = () => (
  <FaqItem
    id={WRAP_FAQ_ID.stakingRewards}
    title="Do I get my staking rewards if I wrap stETH to wstETH?"
  >
    <Body>
      Yes, wrapped stETH gets staking rewards at the same rate as regular stETH.
      When you keep your stETH in a wrapper you cannot see your daily staking
      rewards. However, when you unwrap your wstETH your new stETH balance will
      have increased relative to pre-wrapped amount to reflect your received
      rewards.
    </Body>
  </FaqItem>
);

export const ClaimRewardsFaq = () => (
  <FaqItem
    id={WRAP_FAQ_ID.claimRewards}
    title="Do I need to claim my staking rewards if I wrap stETH to wstETH?"
  >
    <Body>No, staking rewards accrue to wstETH automatically.</Body>
  </FaqItem>
);

export const HowToUnwrapFaq = () => (
  <FaqItem
    id={WRAP_FAQ_ID.howToUnwrap}
    title="How could I unwrap wstETH back to stETH?"
  >
    <Body>
      You can unwrap your wstETH tokens using{' '}
      <TextLink
        size="inherit"
        href={STAKE_PATH.wrap}
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowDoIUnwrapWstethUnwrapLink}
      >
        Wrap &amp; Unwrap staking widget
      </TextLink>
      .
    </Body>
  </FaqItem>
);

export const UnwrapBeforeWithdrawalFaq = () => (
  <FaqItem
    id={WRAP_FAQ_ID.unwrapBeforeWithdrawal}
    title="Do I need to unwrap my wstETH before requesting withdrawals?"
  >
    <Body>
      No, you can transform your wstETH to ETH using the{' '}
      <TextLink
        size="inherit"
        href={STAKE_PATH.withdraw}
        data-matomo={
          MATOMO_CLICK_EVENTS_TYPES.faqDoINeedToUnwrapMyWstethWithdrawalsTabs
        }
      >
        Withdrawals Request and Claim tabs
      </TextLink>
      . Note that, under the hood, wstETH will unwrap to stETH first, so your
      request will be denominated in stETH.
    </Body>
  </FaqItem>
);
