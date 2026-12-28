import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { lidoEcosystemPath } from 'utils/lido-ecosystem-path';
import { FaqAnswerList, FaqItem } from 'shared/faq';

import { STAKE_PATH } from '../../routing';

const STETH_DEX_URL = lidoEcosystemPath({
  tokens: ['stETH'],
  categories: ['Get'],
});

type HowToUnstakeFaqProps = {
  /** narrows the L2 integrations link to these chains */
  supportedChainIds?: number[];
};

const HowToUnstake = ({ supportedChainIds }: HowToUnstakeFaqProps) => {
  return (
    <Stack gap={12}>
      <Body>
        On Ethereum Mainnet, you can use our{' '}
        <TextLink
          size="inherit"
          href={STAKE_PATH.withdraw}
          data-matomo={
            MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUnstakeStEthWithdrawals
          }
        >
          Withdrawals Request and Claim tabs
        </TextLink>{' '}
        to unstake stETH and receive ETH at a 1:1 ratio. Also, you can exchange
        stETH on{' '}
        <TextLink
          size="inherit"
          href={STETH_DEX_URL}
          data-matomo={
            MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUnstakeStEthIntegrations
          }
        >
          DEX Lido integrations
        </TextLink>
        .
      </Body>
      <Body>
        On supported L2s, you can exchange wstETH on{' '}
        <TextLink
          size="inherit"
          href={lidoEcosystemPath({
            tokens: ['wstETH'],
            categories: ['Get'],
            chainIds: supportedChainIds,
          })}
          data-matomo={
            MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUnstakeStEthL2Integrations
          }
        >
          DEX Lido integrations
        </TextLink>
        .
      </Body>
    </Stack>
  );
};

export const WhatIsStethFaq = () => (
  <FaqItem id="what-is-steth" title="What are stETH and wstETH?">
    <Body>
      stETH is a transferable rebasing utility token representing a share of the
      total ETH staked through the protocol, which consists of user deposits and
      staking rewards. Because stETH rebases daily, it communicates the position
      of the share daily.
    </Body>
    <Body>
      Wrapped stETH (wstETH) is a non-rebasing version of stETH. Unlike stETH,
      the balance of wstETH remains fixed; instead, the value per unit increases
      to reflect earned rewards. This wrapping process effectively locks the
      staking growth into the token’s price rather than its quantity, making
      wstETH ideal for protocols or scenarios where a constant token balance is
      required.
    </Body>
  </FaqItem>
);

export const HowToGetStethFaq = () => (
  <FaqItem id="how-to-get-steth" title="How can I get stETH?">
    <Body>
      You can get stETH many ways, including interacting with the smart contract
      directly. Yet, it is much easier to use a{' '}
      <TextLink
        size="inherit"
        href={STAKE_PATH.stake}
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetStEthWidget}
      >
        Lido Ethereum staking widget
      </TextLink>
      , stake your tokens directly from{' '}
      <TextLink
        size="inherit"
        href="https://www.ledger.com/coin/wallet/ethereum"
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetStEthLedger}
      >
        Ledger Ethereum wallet
      </TextLink>
      , or in other{' '}
      <TextLink
        size="inherit"
        href={STETH_DEX_URL}
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowCanIGetStEthIntegrations}
      >
        DEX Lido integrations
      </TextLink>
      .
    </Body>
  </FaqItem>
);

export const HowToUseStethFaq = () => (
  <FaqItem id="how-to-use-steth" title="How can I use stETH?">
    <Body>
      You can use your stETH as collateral, for lending, and{' '}
      <TextLink
        size="inherit"
        href={lidoEcosystemPath()}
        data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqHowCanIUseSteth}
      >
        more
      </TextLink>
      .
    </Body>
  </FaqItem>
);

const COVER_PROVIDERS = [
  {
    name: 'Idle Finance',
    href: 'https://idle.finance/',
    event: MATOMO_CLICK_EVENTS_TYPES.faqWhereCanICoverIdleFinance,
  },
  {
    name: 'Nexus Mutual',
    href: 'https://nexusmutual.io/',
    event: MATOMO_CLICK_EVENTS_TYPES.faqWhereCanICoverNexusMutual,
  },
  {
    name: 'Ribbon Finance',
    href: 'https://app.ribbon.finance/',
    event: MATOMO_CLICK_EVENTS_TYPES.faqWhereCanICoverRibbonFinance,
  },
  {
    name: 'Chainproof',
    href: 'https://www.chainproof.co/',
    event: MATOMO_CLICK_EVENTS_TYPES.faqWhereCanICoverChainproof,
  },
];

export const StethCoverFaq = () => (
  <FaqItem id="steth-cover" title="Where can I cover my stETH?">
    <Body>
      There are multiple coverage and insurer providers with different products
      for stETH:
    </Body>
    <FaqAnswerList>
      {COVER_PROVIDERS.map(({ name, href, event }) => (
        <Body as="li" key={name}>
          <TextLink size="inherit" href={href} data-matomo={event}>
            {name}
          </TextLink>
        </Body>
      ))}
    </FaqAnswerList>
    <Body>Check with providers for coverage and insurer conditions.</Body>
  </FaqItem>
);

export const HowToUnstakeFaq = ({
  supportedChainIds,
}: HowToUnstakeFaqProps) => (
  <FaqItem id="how-to-unstake" title="How can I unstake stETH?">
    <HowToUnstake supportedChainIds={supportedChainIds} />
  </FaqItem>
);
