import {
  lendPath,
  type LendPageId,
  PUBLISHED_LEND_PAGES,
} from './routing/pages';

const titles: Record<LendPageId, string> = {
  catalog: 'App | Lido Lend',
  eth: 'ETH market | Lido Lend',
  'usdc-dejaaa': 'USDC | deJAAA market | Lido Lend',
  'usdc-dejtrsy': 'USDC | deJTRSY market | Lido Lend',
};

export const lendRouteMeta = Object.fromEntries(
  PUBLISHED_LEND_PAGES.map((page: LendPageId) => [
    lendPath(page),
    {
      title: titles[page],
      description:
        'On-chain lending and borrowing made easy with Lido Lend. Get started today.',
    },
  ]),
);
