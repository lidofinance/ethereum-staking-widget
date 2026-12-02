import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { DATA_UNAVAILABLE } from 'consts/text';
import { useProtocolFee } from 'shared/hooks/use-protocol-fee';

import { AUDITS_URL, TERMS_URL } from '../shared-entries';
import { FaqList } from '../styles';
import type { FaqEntry } from '../types';

const LidoFee = () => {
  const { data, isLoading } = useProtocolFee();
  const fee =
    isLoading || !data?.totalFeeString
      ? DATA_UNAVAILABLE
      : `${data.totalFeeString}%`;

  return (
    <Body>
      The protocol applies a {fee} fee on staking rewards. This fee is split
      between node operators and the Lido DAO. That means the users receive 90%
      of the staking rewards returned by the networks.
    </Body>
  );
};

export const WHAT_IS_LIDO: FaqEntry = {
  id: 'what-is-lido',
  title: 'What is Lido?',
  content: (
    <Body>
      Lido is the name of a family of open-source peer-to-system software tools
      deployed and functioning on the Ethereum blockchain network. The software
      enables users to mint transferable utility tokens, which receive rewards
      linked to the related validation activities of writing data to the
      blockchain, while the tokens can be used in other on-chain activities.
    </Body>
  ),
};

export const HOW_DOES_LIDO_WORK: FaqEntry = {
  id: 'how-does-lido-work',
  title: 'How does Lido work?',
  content: (
    <Body>
      While each network works differently, generally, the Lido protocols batch
      user tokens to stake with validators and route the staking packages to
      network staking contracts. Users mint amounts of stTokens which correspond
      to the amount of tokens sent as stake and they receive staking rewards.
      When they unstake, they burn the stToken to initiate the network-specific
      withdrawal process to withdraw the balance of stake and rewards.
    </Body>
  ),
};

export const SECURITY_MEASURES: FaqEntry = {
  id: 'security-measures',
  title: 'What security measures does the Lido protocol have in place?',
  content: (
    <Stack gap={12}>
      <Body>
        In order to provide users with a safe staking platform, the Lido
        protocol fits the next points:
      </Body>
      <FaqList>
        <Body as="li">Open-sourcing & continuous review of all code.</Body>
        <Body as="li">
          Committee of elected, best-in-class validators to minimise staking
          risk.
        </Body>
        <Body as="li">
          Use of non-custodial staking service to eliminate counterparty risk.
        </Body>
        <Body as="li">
          Use of DAO for governance decisions &amp; to manage risk factors.
        </Body>
        <Body as="li">
          Lido has been audited by Certora, StateMind, Hexens, ChainSecurity,
          Oxorio, MixBytes, SigmaPrime, Quantstamp. Lido audits can be found in
          more detail{' '}
          <TextLink
            size="inherit"
            href={AUDITS_URL}
            data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqSafeWorkWithLidoAudits}
          >
            here
          </TextLink>
          .
        </Body>
      </FaqList>
      <Body>
        Please note that despite these factors potential risks still apply. For
        further information and details please visit the{' '}
        <TextLink size="inherit" href={TERMS_URL}>
          Terms of Use
        </TextLink>
        , and read the risks of staking with Lido referenced below.
      </Body>
    </Stack>
  ),
};

export const LIDO_APR: FaqEntry = {
  id: 'lido-apr',
  title: 'What is Lido staking APR for Ethereum?',
  content: (
    <Stack gap={12}>
      <Body>
        Lido staking APR for Ethereum = Protocol APR * (1 - Protocol fee)
      </Body>
      <Body>
        Protocol APR — the overall Consensus Layer (CL) and Execution Layer (EL)
        rewards received by Lido validators to total pooled ETH estimated as the
        moving average of the last seven days.
      </Body>
      <Body>
        Protocol fee — Lido applies a 10% fee on staking rewards that are split
        between node operators and the DAO Treasury.
      </Body>
      <Body>
        Please note that APR figures are only estimates and subject to change at
        any time. Past performance is not a guarantee of future results. Rewards
        are influenced by factors outside the platform’s control, including
        changes to blockchain protocols and validator performance.
      </Body>
      <Body>
        You can find more about Lido APR on Ethereum on the{' '}
        <TextLink
          size="inherit"
          href={`${config.rootOrigin}/how-lido-works/apr-and-rewards-calculator`}
          data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqLidoEthAprEthLandingPage}
        >
          APR and Rewards Calculator page
        </TextLink>{' '}
        and in our{' '}
        <TextLink
          size="inherit"
          href={`${config.docsOrigin}/#liquid-staking`}
          data-matomo={MATOMO_CLICK_EVENTS_TYPES.faqLidoEthAprDocs}
        >
          Docs
        </TextLink>
        .
      </Body>
    </Stack>
  ),
};

export const LIDO_FEE: FaqEntry = {
  id: 'lido-fee',
  title: 'What fee is applied by Lido? What is this used for?',
  content: <LidoFee />,
};
