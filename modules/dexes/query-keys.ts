import { defineQueryKeys, keyBy, keyByChain } from 'modules/query';

import type { Token } from 'consts/tokens';

type TokenListArgs = { url: string };

export const dexesKeys = defineQueryKeys('dexes', {
  cowswap: {
    /** 1 sellToken in buyToken */
    rate: keyByChain<{ sellToken: Token; buyToken: Token }>(),
    tokenListAvailability: keyBy<TokenListArgs>(),
  },
});
