import { defineQueryKeys, keyByAccount } from 'modules/query';

export const portfolioKeys = defineQueryKeys('portfolio', {
  /** what the Overview tab shows: its Refresh re-reads all of it */
  overview: {
    /** the slow portfolio API reads the Refresh button spins for */
    api: {
      positions: keyByAccount(),
      rewards: keyByAccount(),
    },
    /** Ethereum reads, whatever chain the wallet is on */
    mainnet: {
      balances: keyByAccount(),
      earnPositions: keyByAccount(),
      mainTokens: keyByAccount(),
    },
  },
  /** paged history: a refresh resets it instead of re-reading every page */
  transactions: keyByAccount(),
});
