import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';
import type { CHAIN_ID } from 'consts/chains';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { getPrettyChainName } from 'modules/web3';
import { FaqItem } from 'shared/faq';

import { TERMS_URL } from '../../faq';

type DirectStakingProps = {
  chainId: number;
};

const DirectStaking = ({ chainId }: DirectStakingProps) => {
  const l2Stake = useConfig().externalConfig.products.stake.staking.l2;
  const { liquidityTarget } =
    l2Stake.perChain[chainId as CHAIN_ID] ?? l2Stake.common;
  const chain = getPrettyChainName(chainId);

  return (
    <Stack gap={12}>
      <Body>
        Direct staking on {chain} allows you to stake ETH and receive wstETH on
        the same network, without bridging your tokens to Ethereum and back.
      </Body>
      <Body>
        When you stake, your ETH is exchanged for wstETH from a liquidity pool
        on {chain}. The exchange rate is determined by a Chainlink price feed.
      </Body>
      <Body>
        The ETH accumulated in the pool is periodically sent to Ethereum via
        Chainlink CCIP, staked through the Lido protocol, and the resulting
        wstETH is bridged back to {chain} to replenish the pool. The pool holds
        liquidity equivalent to {liquidityTarget} stETH and is replenished
        automatically once its balance reaches a set threshold.
      </Body>
      <Body>
        If the amount you want to stake exceeds the liquidity available in the
        pool, you can stake a smaller amount or wait until the pool is
        replenished.
      </Body>
      <Body>
        Please note that this capability relies on third-party infrastructure,
        including Chainlink CCIP and price feeds, which may involve additional
        risks. For further information, please read the{' '}
        <TextLink size="inherit" href={TERMS_URL}>
          Terms of Use
        </TextLink>
        . You can find more technical details in the{' '}
        <TextLink
          size="inherit"
          href="https://docs.chain.link/quickstarts/ccip-direct-staking"
        >
          Chainlink documentation
        </TextLink>
        .
      </Body>
    </Stack>
  );
};

export const DirectStakingFaq = ({ chainId }: DirectStakingProps) => (
  <FaqItem
    id="direct-staking"
    title={`How does direct staking on ${getPrettyChainName(chainId)} work?`}
    openEvent={MATOMO_CLICK_EVENTS_TYPES.faqHowDoesDirectStakingWork}
  >
    <DirectStaking chainId={chainId} />
  </FaqItem>
);
