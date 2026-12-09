import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';
import { config } from 'config';
import { lidoEcosystemPath } from 'utils/lido-ecosystem-path';

export const WhyReceiveWstethOnWithdrawal: FC = () => {
  return (
    <FaqItem
      id="why-receive-wsteth-on-withdrawal"
      title="Why, even though deposits are made in ETH/WETH/wstETH, do I only receive wstETH on withdrawal?"
    >
      <Body>
        Withdrawals are processed in wstETH because this format allows the vault
        to reduce the time to claim and complete a withdrawal. By receiving
        wstETH, you will continue to accrue staking APR while you hold it. Also,
        wstETH is widely{' '}
        <TextLink
          size="inherit"
          href={lidoEcosystemPath({ tokens: ['wstETH'], criteria: 'and' })}
        >
          accepted in DeFi
        </TextLink>
        , so you can use it across protocols,{' '}
        <TextLink size="inherit" href={`${config.rootOrigin}/lido-multichain`}>
          bridge it to other networks
        </TextLink>
        , or convert it into ETH through{' '}
        <TextLink
          size="inherit"
          href={`${config.selfOrigin}/withdrawals/request`}
        >
          Lido withdrawals
        </TextLink>
        , or secondary markets.
      </Body>
    </FaqItem>
  );
};
