export const LEND_MARKET_IDS = ['eth', 'usdc-dejaaa', 'usdc-dejtrsy'] as const;

export type LendMarketId = (typeof LEND_MARKET_IDS)[number];
