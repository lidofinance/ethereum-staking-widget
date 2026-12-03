import { Body, Stack } from '@lidofinance/lido-app-ui';

import { FaqItem, FaqList } from '../../faq';

import { WITHDRAW_FAQ_ID } from './ids';

export const WhatAreWithdrawalsFaq = () => (
  <FaqItem id="what-are-withdrawals" title="What are withdrawals?">
    <Body>
      Users can unstake their stETH or wstETH through withdrawals. Upon
      unstaking stETH, they will receive ETH at a 1:1 ratio. When unstaking
      wstETH, the unwrapping process will take place seamlessly in the
      background.
    </Body>
  </FaqItem>
);

export const ExitOptionsFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.exitOptions}
    title="What are my options to exit staking?"
  >
    <Stack gap={12}>
      <Body>Users have two ways to exit their staked position:</Body>
      <FaqList as="ol">
        <Body as="li">
          <Body as="span" weight="semibold">
            Withdraw via Lido Withdrawals
          </Body>{' '}
          - unstake and receive ETH at a 1:1 ratio after the withdrawal waiting
          period
        </Body>
        <Body as="li">
          <Body as="span" weight="semibold">
            Swap via CowSwap
          </Body>{' '}
          - instantly exchange stETH or wstETH into other tokens directly using
          CowSwap through the Lido UI
        </Body>
      </FaqList>
    </Stack>
  </FaqItem>
);

export const WithdrawalVsSwapFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.withdrawalVsSwap}
    title="What is the difference between withdrawal and swap?"
  >
    <Stack gap={12}>
      <Body weight="semibold">Withdrawal via Lido:</Body>
      <FaqList as="ol">
        <Body as="li">ETH at a fixed 1:1 rate</Body>
        <Body as="li">Requires waiting time (typically 1–5 days)</Body>
        <Body as="li">No price impact</Body>
        <Body as="li">Subject to queue and protocol conditions</Body>
      </FaqList>
      <Body weight="semibold">Swap via CowSwap:</Body>
      <FaqList as="ol">
        <Body as="li">Instant execution</Body>
        <Body as="li">No waiting period</Body>
        <Body as="li">Market-based rate (may differ from 1:1)</Body>
        <Body as="li">Access to multiple assets</Body>
        <Body as="li">Powered by CowSwap</Body>
      </FaqList>
    </Stack>
  </FaqItem>
);

export const SwapAssetsFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.swapAssets}
    title="Which assets can I receive when using swap?"
  >
    <Body>
      When using CowSwap, you can swap your stETH or wstETH into: ETH, WETH,
      USDC, USDT, USDS and WBTC.
    </Body>
  </FaqItem>
);

export const HowToSwapFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.howToSwap}
    title="How do I swap my stETH or wstETH?"
  >
    <Body>
      In the Lido UI, select the DEX option powered by CowSwap, choose the token
      you want to receive, and confirm the transaction in your wallet. The swap
      will be executed without a withdrawal waiting period.
    </Body>
  </FaqItem>
);

export const RewardsAfterWithdrawalFaq = () => (
  <FaqItem
    id="rewards-after-withdrawal"
    title="Do I still get rewards after I withdraw or swap?"
  >
    <Body>
      No. After you request a withdrawal or execute a swap, the stETH/wstETH
      submitted will not receive staking rewards on top of your submitted
      balance.
    </Body>
  </FaqItem>
);

export const WithdrawalFeeFaq = () => (
  <FaqItem id="withdrawal-fee" title="Is there a fee for withdrawal or swap?">
    <Body>
      There’s no withdrawal fee, but as with any Ethereum interaction, there
      will be a network gas fee. Lido does not collect a fee when you request a
      withdrawal. Swaps via CowSwap may include: market pricing differences,
      solver/execution fees, Lido fee, and Ethereum gas fees.
    </Body>
  </FaqItem>
);
