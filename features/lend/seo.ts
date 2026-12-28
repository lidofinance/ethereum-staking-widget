import { LEND_DEPLOYMENTS } from '../../modules/lend/deployments';
import { LEND_MARKET_IDS, lendPath, type LendPageId } from './routing/pages';

// Loaded by the prerender pipeline too: data and relative imports only.

const LEND_DESCRIPTION =
  'On-chain lending and borrowing made easy with Lido Lend. Get started today.';

const LEND_PAGE_TITLES: Record<LendPageId, string> = {
  catalog: 'Lido Lend | Lido',
  eth: 'ETH market | Lido Lend',
  'usdc-dejaaa': 'USDC | deJAAA market | Lido Lend',
  'usdc-dejtrsy': 'USDC | deJTRSY market | Lido Lend',
};

export const getLendPageMeta = (page: LendPageId) => ({
  title: LEND_PAGE_TITLES[page],
  description: LEND_DESCRIPTION,
});

// Static HTML and the sitemap carry the pages of the mainnet deployment only.
const PRERENDERED_LEND_PAGES: LendPageId[] = [
  'catalog',
  ...(LEND_DEPLOYMENTS.mainnet.markets.map(({ id }) => id) as LendPageId[]),
];

export const lendRouteMeta = Object.fromEntries(
  PRERENDERED_LEND_PAGES.map((page) => [lendPath(page), getLendPageMeta(page)]),
);

// The markets of the test deployments: nginx serves the catalog HTML for them.
export const lendAppShellPaths = LEND_MARKET_IDS.filter(
  (marketId) => !PRERENDERED_LEND_PAGES.includes(marketId),
).map(lendPath);
