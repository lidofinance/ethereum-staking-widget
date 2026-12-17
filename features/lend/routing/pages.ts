import { LEND_PATH } from '../../../consts/urls';

export const LEND_MARKET_IDS = ['eth', 'usdc-dejaaa', 'usdc-dejtrsy'] as const;

export type LendMarketId = (typeof LEND_MARKET_IDS)[number];

export type LendPageId = 'catalog' | LendMarketId;

export const lendPath = (page: LendPageId): string =>
  page === 'catalog' ? LEND_PATH : `${LEND_PATH}/markets/${page}`;

// Only pages shipped for every deployment of this image can be published here.
export const PUBLISHED_LEND_PAGES = [] as const satisfies readonly LendPageId[];
