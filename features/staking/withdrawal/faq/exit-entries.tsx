import { Body, Stack } from '@lidofinance/lido-app-ui';

import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap';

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
      <Body>You can exit your staked position in two ways:</Body>
      <FaqList as="ol">
        <Body as="li">
          <Body as="span" weight="semibold">
            Withdraw
          </Body>{' '}
          — unstake via Lido Withdrawals and receive ETH 1:1 after the
          withdrawal waiting period.
        </Body>
        <Body as="li">
          <Body as="span" weight="semibold">
            Swap
          </Body>{' '}
          — instantly swap your stETH or wstETH for other tokens with Swap on
          DEX, powered by CoW Swap.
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
      <Body weight="semibold">Withdrawal via Lido Withdrawals:</Body>
      <FaqList as="ul">
        <Body as="li">
          Receive ETH 1:1 for stETH (subject to protocol conditions)
        </Body>
        <Body as="li">Two steps: request, then claim</Body>
        <Body as="li">Waiting time, typically 1–5 days</Body>
        <Body as="li">No protocol fees (network costs only)</Body>
      </FaqList>
      <Body weight="semibold">Swap powered by CoW Swap:</Body>
      <FaqList as="ul">
        <Body as="li">Market rate, which may differ from 1:1</Body>
        <Body as="li">Instant execution</Body>
        <Body as="li">Swap for a range of tokens</Body>
        <Body as="li">{PARTNER_FEE_PCT}% Lido fee, plus network costs</Body>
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
      With Swap on DEX, you can swap your stETH or wstETH for a range of
      supported tokens.
    </Body>
  </FaqItem>
);

export const HowToSwapFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.howToSwap}
    title="How do I swap my stETH or wstETH?"
  >
    <Body>
      In the Lido interface, pick Swap on DEX, enter the amount, choose the
      token you want to receive, and confirm in your wallet. There&apos;s no
      withdrawal waiting period.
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
      withdrawal. Swaps via CoW Swap may include: market pricing differences,
      solver/execution fees, Lido fee, and Ethereum gas fees.
    </Body>
  </FaqItem>
);
