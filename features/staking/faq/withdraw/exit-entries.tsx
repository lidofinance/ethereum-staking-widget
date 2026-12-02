import { Body, Stack } from '@lidofinance/lido-app-ui';

import { FaqList } from '../styles';
import type { FaqEntry } from '../types';

export const WHAT_ARE_WITHDRAWALS: FaqEntry = {
  id: 'what-are-withdrawals',
  title: 'What are withdrawals?',
  content: (
    <Body>
      Users can unstake their stETH or wstETH through withdrawals. Upon
      unstaking stETH, they will receive ETH at a 1:1 ratio. When unstaking
      wstETH, the unwrapping process will take place seamlessly in the
      background.
    </Body>
  ),
};

export const EXIT_OPTIONS: FaqEntry = {
  id: 'exit-options',
  title: 'What are my options to exit staking?',
  content: (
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
  ),
};

export const WITHDRAWAL_VS_SWAP: FaqEntry = {
  id: 'withdrawal-vs-swap',
  title: 'What is the difference between withdrawal and swap?',
  content: (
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
  ),
};

export const SWAP_ASSETS: FaqEntry = {
  id: 'swap-assets',
  title: 'Which assets can I receive when using swap?',
  content: (
    <Body>
      When using CowSwap, you can swap your stETH or wstETH into: ETH, WETH,
      USDC, USDT, USDS and WBTC.
    </Body>
  ),
};

export const HOW_TO_SWAP: FaqEntry = {
  id: 'how-to-swap',
  title: 'How do I swap my stETH or wstETH?',
  content: (
    <Body>
      In the Lido UI, select the DEX option powered by CowSwap, choose the token
      you want to receive, and confirm the transaction in your wallet. The swap
      will be executed without a withdrawal waiting period.
    </Body>
  ),
};

export const REWARDS_AFTER_WITHDRAWAL: FaqEntry = {
  id: 'rewards-after-withdrawal',
  title: 'Do I still get rewards after I withdraw or swap?',
  content: (
    <Body>
      No. After you request a withdrawal or execute a swap, the stETH/wstETH
      submitted will not receive staking rewards on top of your submitted
      balance.
    </Body>
  ),
};

export const WITHDRAWAL_FEE: FaqEntry = {
  id: 'withdrawal-fee',
  title: 'Is there a fee for withdrawal or swap?',
  content: (
    <Body>
      There’s no withdrawal fee, but as with any Ethereum interaction, there
      will be a network gas fee. Lido does not collect a fee when you request a
      withdrawal. Swaps via CowSwap may include: market pricing differences,
      solver/execution fees, Lido fee, and Ethereum gas fees.
    </Body>
  ),
};
