import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

export const WhatIsLidoDVV: FC = () => {
  const LEARN_MORE_PATH = 'https://docs.mellow.finance/dvsteth-vault/overview';
  const TWITTER_POST_PATH =
    'https://x.com/LidoFinance/status/2044837898235646021';

  return (
    <FaqItem
      id="what-is-lido-dvv"
      title="What is Lido DVV, and how does it work?"
    >
      <Body>
        The Decentralized Validator Vault accepts ETH deposits to the Lido
        protocol, accelerating the adoption of Distributed Validator Technology
        (DVT) from Obol and SSV Network, which in turn increases Ethereum
        validator security and resilience by distributing control across
        multiple operators, reducing single points of failure and slashing
        risks. Eligible vault users received Obol and SSV tokens{' '}
        <TextLink size="inherit" href={TWITTER_POST_PATH}>
          until the end of April
        </TextLink>
        , based on the number of corresponding DVT-based validators active in
        the Lido protocol.{' '}
        <TextLink size="inherit" href={LEARN_MORE_PATH}>
          Learn more.
        </TextLink>
      </Body>
    </FaqItem>
  );
};
