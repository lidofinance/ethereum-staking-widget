import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';
import { config } from 'config';
import { lidoEcosystemPath } from 'utils/lido-ecosystem-path';
import { LocalLink } from 'shared/components/local-link';
import { WITHDRAW_PATH } from 'consts/urls';

export const WhyOnlyWstethOnWithdrawal: FC = () => {
  const MULTICHAIN_PATH = `${config.rootOrigin}/lido-multichain`;
  const ECOSYSTEM_PATH = lidoEcosystemPath({
    tokens: ['wstETH'],
    criteria: 'and',
  });

  return (
    <FaqItem
      id="why-only-wsteth-on-withdrawal"
      title="Why, even though deposits are made in ETH/WETH, do I only receive wstETH on withdrawal?"
    >
      <Body>
        Withdrawals are processed in wstETH because this format allows the vault
        to reduce the time to claim and complete a withdrawal. By receiving
        wstETH, you will continue to accrue staking APR while you hold it. Also,
        wstETH is widely{' '}
        <TextLink size="inherit" href={ECOSYSTEM_PATH}>
          accepted in DeFi
        </TextLink>
        , so you can use it across protocols,{' '}
        <TextLink size="inherit" href={MULTICHAIN_PATH}>
          bridge it to other networks
        </TextLink>
        , or convert it into ETH through{' '}
        <LocalLink href={WITHDRAW_PATH}>Lido withdrawals</LocalLink>, or
        secondary markets.
      </Body>
    </FaqItem>
  );
};
