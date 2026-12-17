import type { LendMarketId } from './markets';

export type LendPageId = 'catalog' | LendMarketId;

// Only pages shipped for every deployment of this image can be published here.
export const PUBLISHED_LEND_PAGES = [] as const satisfies readonly LendPageId[];
