import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { superbridgeWstethLink } from 'consts/external-links';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { lidoEcosystemPath } from 'utils/lido-ecosystem-path';

import { STAKE_PATH } from '../../routing';
import { FaqItem } from '../../faq';

import { WRAP_FAQ_ID } from './ids';

type WrapFaqL2 = {
  name: string;
  bridge: Parameters<typeof superbridgeWstethLink>[0];
  events: {
    getWrap: MATOMO_CLICK_EVENTS_TYPES;
    getBridge: MATOMO_CLICK_EVENTS_TYPES;
    getIntegrations: MATOMO_CLICK_EVENTS_TYPES;
    useDefi: MATOMO_CLICK_EVENTS_TYPES;
    unwrap: MATOMO_CLICK_EVENTS_TYPES;
    unstakeBridge: MATOMO_CLICK_EVENTS_TYPES;
    unstakeWithdrawals: MATOMO_CLICK_EVENTS_TYPES;
  };
};

export const OPTIMISM_FAQ: WrapFaqL2 = {
  name: 'Optimism',
  bridge: 'optimism',
  events: {
    getWrap: MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethOnOptimismWrapLink,
    getBridge:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethOnOptimismBridgeYourWstETHFromEthereumToOptimism,
    getIntegrations:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethOnOptimismIntegrations,
    useDefi:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUseWstethOnOptimismDefiProtocols,
    unwrap:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCouldIUnwrapWstETHBackToStETHOnOptimismUnwrapLink,
    unstakeBridge:
      MATOMO_CLICK_EVENTS_TYPES.faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromOptimismBridgeYourWstETHOrStETHBack,
    unstakeWithdrawals:
      MATOMO_CLICK_EVENTS_TYPES.faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromOptimismWithdrawalsRequestAndClaim,
  },
};

export const UNICHAIN_FAQ: WrapFaqL2 = {
  name: 'Unichain',
  bridge: 'unichain',
  events: {
    getWrap: MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethOnUnichainWrapLink,
    getBridge:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethOnUnichainBridgeYourWstETHFromEthereumToUnichain,
    getIntegrations:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetWstethOnUnichainIntegrations,
    useDefi:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUseWstethOnUnichainDefiProtocols,
    unwrap:
      MATOMO_CLICK_EVENTS_TYPES.faqHowCouldIUnwrapWstETHBackToStETHOnUnichainUnwrapLink,
    unstakeBridge:
      MATOMO_CLICK_EVENTS_TYPES.faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromUnichainBridgeYourWstETHOrStETHBack,
    unstakeWithdrawals:
      MATOMO_CLICK_EVENTS_TYPES.faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromUnichainWithdrawalsRequestAndClaim,
  },
};

/** the wrap FAQ items of an L2 with wstETH bridged from Ethereum */
export const L2WrapFaqItems = ({ name, bridge, events }: WrapFaqL2) => (
  <>
    <FaqItem id={WRAP_FAQ_ID.whatIsWsteth} title="What is wstETH?">
      <Body>
        wstETH (wrapped stETH) is a non-rebaseable version of stETH,
        wstETH&apos;s price denominated in stETH changes instead. The wstETH
        balance can only be changed upon transfers, minting, and burning. At any
        given time, anyone holding wstETH can convert any amount of it to stETH
        at a fixed rate, and vice versa. Normally, the rate gets updated once a
        day, when stETH undergoes a rebase.
      </Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.howToGetWsteth}
      title={`How can I get wstETH on ${name}?`}
    >
      <Body>
        You can wrap your stETH tokens using the{' '}
        <TextLink
          size="inherit"
          href={STAKE_PATH.wrap}
          data-matomo={events.getWrap}
        >
          Wrap &amp; Unwrap staking widget
        </TextLink>{' '}
        on {name},{' '}
        <TextLink
          size="inherit"
          href={superbridgeWstethLink(bridge, 'to-l2')}
          data-matomo={events.getBridge}
        >
          bridge your wstETH from Ethereum to {name}
        </TextLink>
        , or use the{' '}
        <TextLink
          size="inherit"
          href={lidoEcosystemPath({ tokens: ['wstETH'], categories: ['Get'] })}
          data-matomo={events.getIntegrations}
        >
          DEX Lido integrations
        </TextLink>
        .
      </Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.howToUseWsteth}
      title={`How can I use wstETH on ${name}?`}
    >
      <Body>
        wstETH is useful across{' '}
        <TextLink
          size="inherit"
          href={lidoEcosystemPath({ tokens: ['wstETH'] })}
          data-matomo={events.useDefi}
        >
          DeFi protocols
        </TextLink>
        , which are based on constant balance tokens.
      </Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.stakeOnL2}
      title={`Can I stake my ETH directly on ${name}?`}
    >
      <Body>
        No, staking in the Lido Protocol is available only on the Ethereum
        mainnet.
      </Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.stakingRewards}
      title={`Do I still get staking rewards with stETH or wstETH on ${name}?`}
    >
      <Body>
        Yes, wrapped stETH gets staking rewards at the same rate as regular
        stETH. When you keep your stETH in a wrapper, you cannot see your daily
        staking rewards. However, when you unwrap your wstETH your new stETH
        balance will have increased relative to the pre-wrapped amount to
        reflect your received rewards, regardless of whether it&apos;s held on
        Ethereum or {name}.
      </Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.claimRewards}
      title={`Do I need to claim my staking rewards if I wrap stETH to wstETH on ${name}?`}
    >
      <Body>No, staking rewards accrue to wstETH automatically.</Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.howToUnwrap}
      title={`How could I unwrap wstETH back to stETH on ${name}?`}
    >
      <Body>
        You can unwrap your wstETH tokens using{' '}
        <TextLink
          size="inherit"
          href={STAKE_PATH.wrap}
          data-matomo={events.unwrap}
        >
          Wrap &amp; Unwrap staking widget
        </TextLink>
        .
      </Body>
    </FaqItem>
    <FaqItem
      id={WRAP_FAQ_ID.unstakeFromL2}
      title={`What happens if I want to unstake ETH on Ethereum? Can I do that from ${name}?`}
    >
      <Body>
        You would need to{' '}
        <TextLink
          size="inherit"
          href={superbridgeWstethLink(bridge, 'to-mainnet')}
          data-matomo={events.unstakeBridge}
        >
          bridge your wstETH or stETH back
        </TextLink>{' '}
        to Ethereum mainnet first. Once on the mainnet, you can transform your
        wstETH or stETH to ETH using the{' '}
        <TextLink
          size="inherit"
          href={STAKE_PATH.withdraw}
          data-matomo={events.unstakeWithdrawals}
        >
          Withdrawals Request and Claim
        </TextLink>{' '}
        tabs.
      </Body>
    </FaqItem>
  </>
);
